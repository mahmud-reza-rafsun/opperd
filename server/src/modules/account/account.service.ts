import status from "http-status";
import {
  Appearance,
  Prisma,
  ProductStatus,
  ProfileVisibility,
  Role,
  User,
  UserStatus,
} from "@prisma/client";
// better-auth nijei password hash/verify-e ei function gula use kore
// (lib/auth-e alada password config nai), tai account password-o
// ek-i poddhotite verify/hash hobe.
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { prisma } from "../../database/prisma";
import { AppError } from "../../shared/errors/appError";

// Frontend contract onujayi flat settings object — er baire field na.
const serializeSettings = (user: User) => ({
  id: user.id,
  name: user.name,
  username: user.username,
  bio: user.bio,
  image: user.image,
  email: user.email,
  emailVerified: user.emailVerified,
  phone: user.phone,
  countryName: user.countryName,
  state: user.state,
  city: user.city,
  address: user.address,
  postalCode: user.postalCode,
  role: user.role,
  authProvider: user.authProvider,
  createdAt: user.createdAt,
  notifyEmail: user.notifyEmail,
  notifyOrderUpdates: user.notifyOrderUpdates,
  notifyPromotions: user.notifyPromotions,
  notifyMessages: user.notifyMessages,
  profileVisibility: user.profileVisibility,
  showEmail: user.showEmail,
  showPhone: user.showPhone,
  appearance: user.appearance,
  language: user.language,
  deactivatedAt: user.deactivatedAt,
});

// Login kora user-ke DB theke fresh ana hoy: deleted/blocked/
// deactivated hole settings endpoint cholbe na (purono JWT thakleo).
const getActiveUser = async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.isDeleted || user.status === UserStatus.DELETED) {
    throw new AppError(status.NOT_FOUND, "User not found");
  }
  if (user.status === UserStatus.BLOCKED) {
    throw new AppError(status.FORBIDDEN, "User is blocked");
  }
  if (user.deactivatedAt) {
    throw new AppError(
      status.FORBIDDEN,
      "Account is deactivated. Log in again to reactivate it.",
    );
  }
  return user;
};

const getSettings = async (userId: string) =>
  serializeSettings(await getActiveUser(userId));

export interface IUpdateProfilePayload {
  name?: string;
  username?: string | null;
  bio?: string | null;
  image?: string | null;
  phone?: string | null;
  countryName?: string | null;
  state?: string | null;
  city?: string | null;
  address?: string | null;
  postalCode?: string | null;
}

// Khali string ele clear (null), na hole trim kora value.
const clearable = (value: string | null | undefined) =>
  value === undefined ? undefined : value?.trim() ? value.trim() : null;

const updateProfile = async (
  userId: string,
  payload: IUpdateProfilePayload,
) => {
  const user = await getActiveUser(userId);

  const data: Prisma.UserUpdateInput = {};
  if (payload.name !== undefined) data.name = payload.name.trim();
  if (payload.bio !== undefined) data.bio = clearable(payload.bio);
  if (payload.image !== undefined) data.image = clearable(payload.image);
  if (payload.phone !== undefined) data.phone = clearable(payload.phone);
  if (payload.countryName !== undefined)
    data.countryName = clearable(payload.countryName);
  if (payload.state !== undefined) data.state = clearable(payload.state);
  if (payload.city !== undefined) data.city = clearable(payload.city);
  if (payload.address !== undefined)
    data.address = clearable(payload.address);
  if (payload.postalCode !== undefined)
    data.postalCode = clearable(payload.postalCode);

  if (payload.username !== undefined) {
    if (payload.username === null || !payload.username.trim()) {
      data.username = null;
    } else {
      // Username sobsomoy lowercase-e store hoy
      const username = payload.username.trim().toLowerCase();
      if (username !== user.username) {
        const taken = await prisma.user.findUnique({
          where: { username },
          select: { id: true },
        });
        if (taken && taken.id !== userId) {
          throw new AppError(
            status.CONFLICT,
            "This username is already taken. Please choose another one.",
          );
        }
      }
      data.username = username;
    }
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data,
    });
    return serializeSettings(updated);
  } catch (error) {
    // Race-e dujon ek username nile DB unique index dhore felbe
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        status.CONFLICT,
        "This username is already taken. Please choose another one.",
      );
    }
    throw error;
  }
};

export interface IUpdatePreferencesPayload {
  notifyEmail?: boolean;
  notifyOrderUpdates?: boolean;
  notifyPromotions?: boolean;
  notifyMessages?: boolean;
  profileVisibility?: ProfileVisibility;
  showEmail?: boolean;
  showPhone?: boolean;
  appearance?: Appearance;
  language?: string;
}

const updatePreferences = async (
  userId: string,
  payload: IUpdatePreferencesPayload,
) => {
  await getActiveUser(userId);
  const data: Prisma.UserUpdateInput = {};
  if (payload.notifyEmail !== undefined)
    data.notifyEmail = payload.notifyEmail;
  if (payload.notifyOrderUpdates !== undefined)
    data.notifyOrderUpdates = payload.notifyOrderUpdates;
  if (payload.notifyPromotions !== undefined)
    data.notifyPromotions = payload.notifyPromotions;
  if (payload.notifyMessages !== undefined)
    data.notifyMessages = payload.notifyMessages;
  if (payload.profileVisibility !== undefined)
    data.profileVisibility = payload.profileVisibility;
  if (payload.showEmail !== undefined) data.showEmail = payload.showEmail;
  if (payload.showPhone !== undefined) data.showPhone = payload.showPhone;
  if (payload.appearance !== undefined) data.appearance = payload.appearance;
  if (payload.language !== undefined)
    data.language = payload.language.trim().toLowerCase();

  const updated = await prisma.user.update({ where: { id: userId }, data });
  return serializeSettings(updated);
};

// Credential (email/password) account thakle tar record, na hole null.
// Google-only account-e password thake na.
const getCredentialAccount = (userId: string) =>
  prisma.account.findFirst({
    where: { userId, providerId: "credential", password: { not: null } },
  });

const verifyCurrentPassword = async (
  userId: string,
  password: string | undefined,
  action: string,
) => {
  const account = await getCredentialAccount(userId);
  if (!account?.password) return null; // Google-only: password lage na
  if (!password) {
    throw new AppError(
      status.BAD_REQUEST,
      `Password is required to ${action}`,
    );
  }
  let matches = false;
  try {
    matches = await verifyPassword({ hash: account.password, password });
  } catch {
    matches = false;
  }
  if (!matches) {
    throw new AppError(status.UNAUTHORIZED, "Current password is incorrect");
  }
  return account;
};

const changePassword = async (
  userId: string,
  payload: { currentPassword: string; newPassword: string },
  currentSessionToken?: string,
) => {
  await getActiveUser(userId);
  const account = await getCredentialAccount(userId);
  if (!account?.password) {
    throw new AppError(
      status.BAD_REQUEST,
      "This account uses Google sign-in and has no password to change.",
    );
  }
  if (payload.newPassword === payload.currentPassword) {
    throw new AppError(
      status.BAD_REQUEST,
      "New password must be different from the current password",
    );
  }
  await verifyCurrentPassword(userId, payload.currentPassword, "change your password");

  const hashed = await hashPassword(payload.newPassword);

  // Password bodle gele onno sob session + purono JWT batil.
  // Current session thakbe; controller fresh JWT cookie diye dey.
  const [, updatedUser] = await prisma.$transaction([
    prisma.account.update({
      where: { id: account.id },
      data: { password: hashed },
    }),
    prisma.user.update({
      where: { id: userId },
      data: {
        needPasswordChange: false,
        tokenVersion: { increment: 1 },
      },
    }),
    prisma.session.deleteMany({
      where: {
        userId,
        ...(currentSessionToken
          ? { token: { not: currentSessionToken } }
          : {}),
      },
    }),
  ]);

  return { user: updatedUser };
};

const logoutAll = async (userId: string) => {
  await getActiveUser(userId);
  await prisma.$transaction([
    prisma.session.deleteMany({ where: { userId } }),
    // tokenVersion barale sob device-er JWT access token-o batil hoy
    prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    }),
  ]);
  return { loggedOutAll: true };
};

const deactivateAccount = async (
  userId: string,
  payload: { password?: string },
) => {
  const user = await getActiveUser(userId);
  if (user.role === Role.SUPER_ADMIN) {
    throw new AppError(
      status.BAD_REQUEST,
      "Super admin account cannot be deactivated",
    );
  }
  await verifyCurrentPassword(userId, payload.password, "deactivate your account");

  const deactivatedAt = new Date();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { deactivatedAt, tokenVersion: { increment: 1 } },
    }),
    prisma.session.deleteMany({ where: { userId } }),
  ]);
  return { deactivated: true, deactivatedAt };
};

const deleteAccount = async (
  userId: string,
  payload: { password?: string; confirm: "DELETE" },
) => {
  const user = await getActiveUser(userId);
  if (user.role === Role.SUPER_ADMIN) {
    throw new AppError(
      status.BAD_REQUEST,
      "Super admin account cannot be deleted",
    );
  }
  await verifyCurrentPassword(userId, payload.password, "delete your account");

  const deletedAt = new Date();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        isDeleted: true,
        status: UserStatus.DELETED,
        deletedAt,
        tokenVersion: { increment: 1 },
      },
    }),
    // Tar ACTIVE product gula ar bikrir jonno thakbe na
    prisma.product.updateMany({
      where: { sellerId: userId, status: ProductStatus.ACTIVE },
      data: { status: ProductStatus.DRAFT },
    }),
    prisma.session.deleteMany({ where: { userId } }),
  ]);
  return { deleted: true, deletedAt };
};

// Public profile: privacy setting mene ja dekhano jabe shudhu tai.
const getPublicProfile = async (rawUsername: string) => {
  const username = rawUsername.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { username } });
  if (
    !user ||
    user.isDeleted ||
    user.status === UserStatus.DELETED ||
    user.deactivatedAt
  ) {
    throw new AppError(status.NOT_FOUND, "Profile not found");
  }

  if (user.profileVisibility === ProfileVisibility.PRIVATE) {
    return {
      username: user.username,
      name: user.name,
      image: user.image,
      isPrivate: true,
    };
  }

  const activeProductCount = await prisma.product.count({
    where: {
      sellerId: user.id,
      status: ProductStatus.ACTIVE,
      isDeleted: false,
    },
  });

  return {
    username: user.username,
    name: user.name,
    image: user.image,
    bio: user.bio,
    isPrivate: false,
    memberSince: user.createdAt,
    createdAt: user.createdAt,
    activeProductCount,
    ...(user.showEmail ? { email: user.email } : {}),
    ...(user.showPhone && user.phone ? { phone: user.phone } : {}),
  };
};

export const accountService = {
  getSettings,
  updateProfile,
  updatePreferences,
  changePassword,
  logoutAll,
  deactivateAccount,
  deleteAccount,
  getPublicProfile,
};
