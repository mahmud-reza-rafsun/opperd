import status from "http-status";
import { JwtPayload } from "jsonwebtoken";
import { envVars } from "../../config/env";
import { prisma } from "../../database/prisma";
import { auth } from "../../lib/auth";
import { jwtUtils } from "../../shared/utils/jwt";
import { tokenUtils } from "../../shared/utils/token";
import {
  IChangePasswordPayload,
  ILoginUserPayload,
  IRegisterUserPayload,
  IRequestUser,
  type NeedsVerification,
} from "../../types/auth.type";
import { AppError } from "../../shared/errors/appError";
import { AuthProvider, Role, UserStatus } from "@prisma/client";
import { Request } from "express";
import path from "path";
import ejs from "ejs";
import { transporter } from "../../lib/transporter";
import { TokenPayload } from "google-auth-library";
import { googleClient } from "../../lib/googleAuth";
import { IGoogleLoginPayload } from "../../interface/auth.interface";
import { notifyAdmins, notifyUsers } from "../notification/notification.service";
import {
  createSellerProfile,
  validateSellerPayload,
} from "../seller/seller.service";

// Account module-o (change-password-e fresh cookie) eta reuse kore.
// tokenVersion: logout-all/deactivate/delete/change-password-e DB-te
// bare, tokhon ager version-er JWT checkAuth-e batil hoy.
export const buildTokenPayload = (user: {
  id: string;
  role: string;
  name: string | null;
  email: string;
  status: string | null;
  isDeleted: boolean | null;
  emailVerified: boolean | null;
  tokenVersion?: number | null;
}) => ({
  userId: user.id,
  role: user.role,
  name: user.name,
  email: user.email,
  status: user.status,
  isDeleted: user.isDeleted,
  emailVerified: user.emailVerified,
  tokenVersion: user.tokenVersion ?? 0,
});


// Notun account hole welcome + admin notification.
const notifyNewUser = async (user: { id: string; name: string }) => {
  await notifyUsers([
    {
      userId: user.id,
      type: "WELCOME",
      title: "Welcome to Opperd",
      message: "Your account is ready. Start buying and selling pre-loved products.",
      link: "/products",
      dedupeKey: `user:${user.id}:welcome`,
    },
  ]);
  await notifyAdmins({
    type: "NEW_USER",
    title: "New user joined",
    message: `${user.name} just created an Opperd account.`,
    link: "/users",
    dedupeKey: `user:${user.id}:joined`,
  });
};

const registerUser = async (payload: IRegisterUserPayload) => {
  const { name, email, password, image, seller } = payload || ({} as IRegisterUserPayload);

  // Seller data thakle register-er agei validate: vul hole 400,
  // ordhek account toiri hobe na
  if (seller) {
    validateSellerPayload(seller);
  }

  if (!name?.trim()) {
    throw new AppError(status.BAD_REQUEST, "Name is required");
  }
  if (!email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(status.BAD_REQUEST, "A valid email is required");
  }
  if (!password || password.length < 8) {
    throw new AppError(
      status.BAD_REQUEST,
      "Password must be at least 8 characters",
    );
  }

  if (email) {
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new AppError(status.CONFLICT, "Email already exists");
    }
  }

  let data;
  try {
    data = await auth.api.signUpEmail({
      body: {
        name,
        email,
        password,
        image
      },
    });
  } catch (err: unknown) {
    // Better-auth validation error (invalid email/password)
    // 500 na diye clear 400 dite hobe.
    const msg = err instanceof Error ? err.message : "";
    if (/invalid email/i.test(msg)) {
      throw new AppError(status.BAD_REQUEST, "A valid email is required");
    }
    if (/password/i.test(msg)) {
      throw new AppError(status.BAD_REQUEST, msg);
    }
    if (/already exists|already registered/i.test(msg)) {
      throw new AppError(status.CONFLICT, "Email already exists");
    }
    throw err;
  }

  if (!data.user) {
    throw new AppError(status.BAD_REQUEST, "Failed to register user");
  }

  // Register-er sathe seller account chaile ekhanei toiri hoy
  // (auto ACTIVE, notify shoho). Fail korle user-o muche feli,
  // jate ordhek account na thake.
  let sellerProfile = null;
  if (seller) {
    try {
      sellerProfile = await createSellerProfile(data.user.id, seller);
    } catch (error) {
      await prisma.user
        .delete({ where: { id: data.user.id } })
        .catch(() => undefined);
      throw error;
    }
  }

  await notifyNewUser(data.user);
  try {
    const payload = buildTokenPayload(data.user);
    const accessToken = tokenUtils.getAccessToken(payload);
    const refreshToken = tokenUtils.getRefreshToken(payload);

    return {
      ...data,
      accessToken,
      refreshToken,
      user: data.user,
      sellerProfile,
    };
  } catch (error) {
    await prisma.user.delete({
      where: {
        id: data.user.id,
      },
    });
    throw error;
  }
}

const loginUser = async (payload: ILoginUserPayload, requestHeaders: Headers,) => {
  const { email, password } = payload || ({} as ILoginUserPayload);

  if (!email?.trim() || !password) {
    throw new AppError(status.BAD_REQUEST, "Email and password are required");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new AppError(status.BAD_REQUEST, "A valid email is required");
  }

  let data;
  try {
    data = await auth.api.signInEmail({
      body: {
        email,
        password,
      },
      headers: requestHeaders,
    });
  } catch (err: unknown) {
    let msg = "";
    if (err instanceof Error) msg = err.message;
    else if (err && typeof err === "object") {
      try {
        msg = JSON.stringify(err);
      } catch {
        msg = String(err);
      }
    } else {
      msg = String(err);
    }

    if (
      msg.includes("Email not verified") ||
      msg.toLowerCase().includes("email not verified")
    ) {
      const needsVerification = { needsVerification: true, email };
      return needsVerification as NeedsVerification;
    }
    if (/^invalid email$/i.test(msg.trim()) || /invalid email format/i.test(msg)) {
      throw new AppError(status.BAD_REQUEST, "A valid email is required");
    }
    if (
      msg.toLowerCase().includes("invalid email or password") ||
      msg.toLowerCase().includes("invalid credentials") ||
      msg.toLowerCase().includes("user not found")
    ) {
      throw new AppError(status.UNAUTHORIZED, "Invalid email or password");
    }
    throw err;
  }

  if (data.user.status === UserStatus.BLOCKED) {
    throw new AppError(status.FORBIDDEN, "User is blocked");
  }

  if (data.user.isDeleted || data.user.status === UserStatus.DELETED) {
    throw new AppError(status.NOT_FOUND, "User is deleted");
  }

  // Deactivated account login korlei abar active hoy (Instagram dhache).
  // DB theke fresh user ana hoy tokenVersion-er jonno-o (better-auth
  // user object-e oi field nai).
  let dbUser = await prisma.user.findUnique({
    where: { id: data.user.id },
    select: {
      id: true, role: true, name: true, email: true, status: true,
      isDeleted: true, emailVerified: true, tokenVersion: true,
      deactivatedAt: true,
    },
  });
  if (dbUser?.deactivatedAt) {
    dbUser = await prisma.user.update({
      where: { id: dbUser.id },
      data: { deactivatedAt: null },
    });
  }

  const token = buildTokenPayload(dbUser ?? data.user);
  const accessToken = tokenUtils.getAccessToken(token);
  const refreshToken = tokenUtils.getRefreshToken(token);

  return {
    ...data,
    accessToken,
    refreshToken,
  };
}

const resendOTP = async (email: string) => {
  const isUserExist = await prisma.user.findUnique({ where: { email } });


  if (!isUserExist) {
    throw new AppError(status.NOT_FOUND, "User not found");
  }
  if (isUserExist.emailVerified) {
    throw new AppError(status.BAD_REQUEST, "Email already verified");
  }

  const existingVerification = await prisma.verification.findFirst({
    where: {
      identifier: email,
      expiresAt: {
        gt: new Date(),
      },
    },
  });

  if (existingVerification) {
    throw new AppError(
      status.TOO_MANY_REQUESTS,
      "A verification email was already sent recently. Please check your inbox or try again later.",
    );
  }

  try {
    await auth.api.sendVerificationOTP({
      body: { email, type: "email-verification" },
    });
  } catch (error) {
    console.error("Resend verification OTP failed:", error);
    throw new AppError(
      status.INTERNAL_SERVER_ERROR,
      "Failed to resend verification OTP. Please try again later.",
    );
  }
};

const getMe = async (user: IRequestUser) => {
  const isUserExists = await prisma.user.findUnique({
    where: {
      id: user.id,
    },
  });

  if (!isUserExists) {
    throw new AppError(status.NOT_FOUND, "User not found");
  }

  return isUserExists;
}

const updateProfile = async (
  user: IRequestUser,
  payload: { name?: string; image?: string },
) => {
  const isUserExists = await prisma.user.findUnique({
    where: {
      id: user.id,
    },
  });

  if (!isUserExists) {
    throw new AppError(status.NOT_FOUND, "User not found");
  }

  if (isUserExists.isDeleted || isUserExists.status === UserStatus.DELETED) {
    throw new AppError(status.NOT_FOUND, "User not found");
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      name: payload.name || isUserExists.name,
      image: payload.image || isUserExists.image,
      updatedAt: new Date(),
    },
  });
  return updated;
};

const getNewToken = async (refreshToken: string, sessionToken: string) => {
  const isSessionTokenExists = await prisma.session.findUnique({
    where: {
      token: sessionToken,
    },
    include: {
      user: true,
    },
  });

  if (!isSessionTokenExists) {
    throw new AppError(status.UNAUTHORIZED, "Invalid session token");
  }

  const verifiedRefreshToken = jwtUtils.verifyToken(refreshToken, envVars.REFRESH_TOKEN_SECRET)

  if (!verifiedRefreshToken.success && verifiedRefreshToken.error) {
    throw new AppError(status.UNAUTHORIZED, "Invalid refresh token");
  }

  const data = verifiedRefreshToken.data as JwtPayload;

  if (!data.userId || data.userId !== isSessionTokenExists.userId) {
    throw new AppError(status.UNAUTHORIZED, "Invalid refresh token");
  }

  if (!isSessionTokenExists.user.emailVerified) {
    throw new AppError(
      status.FORBIDDEN,
      "Email not verified. Please verify your email first.",
    );
  }

  const payload = buildTokenPayload(isSessionTokenExists.user);
  const newAccessToken = tokenUtils.getAccessToken(payload);
  const newRefreshToken = tokenUtils.getRefreshToken(payload);

  const { token } = await prisma.session.update({
    where: {
      token: sessionToken,
    },
    data: {
      token: sessionToken,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      updatedAt: new Date(),
    },
  });
  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    sessionToken: token,
  };
}

const changePassword = async (payload: IChangePasswordPayload, sessionToken: string) => {
  const session = await auth.api.getSession({
    headers: new Headers({
      Authorization: `Bearer ${sessionToken}`
    })
  })

  if (!session) {
    throw new AppError(status.UNAUTHORIZED, "Invalid session token");
  }

  const { currentPassword, newPassword } = payload;

  const result = await auth.api.changePassword({
    body: {
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    },
    headers: new Headers({
      Authorization: `Bearer ${sessionToken}`
    })
  })

  if (session.user.needPasswordChange) {
    await prisma.user.update({
      where: {
        id: session.user.id,
      },
      data: {
        needPasswordChange: false,
      }
    });
  }

  // Fresh DB user: tokenVersion shoho token banate hobe, na hole
  // checkAuth purono version bole batil kore dibe
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
  });
  const token = buildTokenPayload(dbUser ?? session.user);
  const accessToken = tokenUtils.getAccessToken(token);
  const refreshToken = tokenUtils.getRefreshToken(token);

  return {
    ...result,
    accessToken,
    refreshToken,
  }
}

const logoutUser = async (sessionToken: string) => {
  if (!sessionToken) return { success: true };
  try {
    await prisma.session.deleteMany({ where: { token: sessionToken } });
  } catch {
    // session record na thakleo logout success
  }
  try {
    return await auth.api.signOut({
      headers: new Headers({
        Authorization: `Bearer ${sessionToken}`,
      }),
    });
  } catch {
    return { success: true };
  }
}

const verifyEmail = async (email: string, otp: string) => {
  let result;
  try {
    result = await auth.api.verifyEmailOTP({
      body: {
        email,
        otp,
      },
    });
  } catch {
    throw new AppError(
      status.BAD_REQUEST,
      "Invalid or expired OTP. Please check the code or request a new one.",
    );
  }

  if (result.status && !result.user.emailVerified) {
    await prisma.user.update({
      where: {
        email,
      },
      data: {
        emailVerified: true,
      }
    });
  }
}

const forgetPassword = async (email: string) => {
  const isUserExist = await prisma.user.findUnique({
    where: {
      email,
    }
  });

  if (!isUserExist) {
    throw new AppError(status.NOT_FOUND, "User not found");
  }

  if (!isUserExist.emailVerified) {
    throw new AppError(status.BAD_REQUEST, "Email not verified");
  }

  if (isUserExist.isDeleted || isUserExist.status === "DELETED") {
    throw new AppError(status.NOT_FOUND, "User not found");
  }

  await auth.api.requestPasswordResetEmailOTP({
    body: {
      email,
    }
  })
}

const resetPassword = async (email: string, otp: string, newPassword: string) => {
  const isUserExist = await prisma.user.findUnique({
    where: {
      email,
    }
  });

  if (!isUserExist) {
    throw new AppError(status.NOT_FOUND, "User not found");
  }

  if (!isUserExist.emailVerified) {
    throw new AppError(status.BAD_REQUEST, "Email not verified");
  }

  if (isUserExist.isDeleted || isUserExist.status === UserStatus.DELETED) {
    throw new AppError(status.NOT_FOUND, "User not found");
  }

  await auth.api.resetPasswordEmailOTP({
    body: {
      email,
      otp,
      password: newPassword,
    }
  })

  if (isUserExist.needPasswordChange) {
    await prisma.user.update({
      where: {
        email,
      },
      data: {
        needPasswordChange: false,
      }
    });
  }

  await prisma.session.deleteMany({
    where: {
      userId: isUserExist.id,
    }
  });
}

const googleLogin = async (payload: IGoogleLoginPayload) => {
  if (!envVars.GOOGLE_CLIENT_ID) {
    throw new AppError(
      status.SERVICE_UNAVAILABLE,
      "Google login is not configured yet. Missing environment variable: GOOGLE_CLIENT_ID",
    );
  }
  if (!payload?.idToken) {
    throw new AppError(status.BAD_REQUEST, "Google idToken is required");
  }
  let googleIdTokenPayload: TokenPayload | null | undefined = null;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: payload.idToken,
      audience: envVars.GOOGLE_CLIENT_ID,
    });

    googleIdTokenPayload = ticket.getPayload();
  } catch (error) {
    throw new AppError(
      status.UNAUTHORIZED,
      "Invalid Or Expired Google Id Token",
    );
  }

  if (!googleIdTokenPayload) {
    throw new AppError(
      status.UNAUTHORIZED,
      "Invalid Or Expired Google Id Token",
    );
  }

  if (!googleIdTokenPayload.email) {
    throw new AppError(status.BAD_REQUEST, "Google Email Not Found");
  }
  if (!googleIdTokenPayload.name) {
    throw new AppError(status.BAD_REQUEST, "Google Email User Name Not Found");
  }

  const ifUserExistWithGoogleAuth = await prisma.user.findUnique({
    where: {
      email: googleIdTokenPayload.email,
      role: Role.CUSTOMER,
      googleId: googleIdTokenPayload.sub,
    },
  });

  let user = ifUserExistWithGoogleAuth;

  if (!ifUserExistWithGoogleAuth) {
    const ifUserExistWithCredentials = await prisma.user.findUnique({
      where: {
        email: googleIdTokenPayload.email,
        role: Role.CUSTOMER,
        authProvider: AuthProvider.CREDENTIAL,
      },
    });

    if (ifUserExistWithCredentials) {
      if (!ifUserExistWithCredentials.emailVerified) {
        throw new AppError(status.FORBIDDEN, "Email Not Verified");
      }

      if (ifUserExistWithCredentials.status === UserStatus.BLOCKED) {
        throw new AppError(status.FORBIDDEN, "User Is Blocked");
      }

      if (
        ifUserExistWithCredentials.isDeleted ||
        ifUserExistWithCredentials.status === UserStatus.DELETED
      ) {
        throw new AppError(status.FORBIDDEN, "User Is Deleted");
      }

      user = await prisma.user.update({
        where: { id: ifUserExistWithCredentials.id },
        data: { googleId: googleIdTokenPayload.sub },
      });
    } else {
      // Google Register
      user = await prisma.user.create({
        data: {
          name: googleIdTokenPayload.name,
          email: googleIdTokenPayload.email,
          image: googleIdTokenPayload.picture || "",
          role: Role.CUSTOMER,
          googleId: googleIdTokenPayload.sub,
          authProvider: AuthProvider.GOOGLE,
          emailVerified: true,
        },
      });

      await notifyNewUser(user);
      // Welcome email fail korle login jeno 500 na dey
      const newUser = user;
      (async () => {
        try {
          const templatePath = path.join(
            process.cwd(),
            "src/app/templates/user-welcome-email.ejs",
          );
          const html = await ejs.renderFile(templatePath, {
            name: newUser.name,
          });

          await transporter.sendMail({
            from: envVars.EMAIL_SENDER.SMTP_FROM,
            to: newUser.email,
            subject: "Welcome To Opperd/ecom",
            html,
          });
        } catch (err) {
          console.error("Welcome email failed", err);
        }
      })();
    }
  }

  if (!user) {
    throw new AppError(status.NOT_FOUND, "User Not Found");
  }

  if (user.status === UserStatus.BLOCKED) {
    throw new AppError(status.FORBIDDEN, "User Is Blocked");
  }

  if (user.isDeleted || user.status === UserStatus.DELETED) {
    throw new AppError(status.FORBIDDEN, "User Is Deleted");
  }

  // Deactivated account Google login-eo abar active hoy
  if (user.deactivatedAt) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { deactivatedAt: null },
    });
  }

  const tokenPayload = buildTokenPayload(user);
  const accessToken = tokenUtils.getAccessToken(tokenPayload);
  const refreshToken = tokenUtils.getRefreshToken(tokenPayload);

  // Session record banano hoy jate /me, /session, refresh-token
  // Google login-eo email login-er motoi kaj kore.
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      token: crypto.randomUUID() + crypto.randomUUID(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  return {
    accessToken,
    refreshToken,
    token: session.token as string | undefined,
    user,
  };
};

const getUserSession = async (req: Request) => {
  const token =
    req.cookies?.["better-auth.session_token"] ||
    req.headers.authorization?.split(" ")[1];

  if (!token) {
    return null;
  }

  const session = await prisma.session.findFirst({
    where: {
      token: token,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      user: true,
    },
  });

  return session;
};

export const authService = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  getNewToken,
  changePassword,
  logoutUser,
  verifyEmail,
  resendOTP,
  forgetPassword,
  resetPassword,
  googleLogin,
  getUserSession
};
