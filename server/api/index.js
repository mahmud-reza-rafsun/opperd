var __esm = (fn, res, err) => () => {
  if (fn)
    try {
      res = fn(fn = 0);
    } catch (e) {
      err = [e];
    }
  if (err)
    throw err[0];
  return res;
};

// src/database/prisma.ts
import"dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
var globalForPrisma, connectionString, poolMax, adapter, prisma;
var init_prisma = __esm(() => {
  globalForPrisma = globalThis;
  connectionString = `${process.env.DATABASE_URL}`;
  poolMax = parseInt(process.env.DATABASE_POOL_MAX || "5", 10);
  adapter = new PrismaPg({
    connectionString,
    max: Number.isFinite(poolMax) && poolMax > 0 ? poolMax : 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    keepAlive: true
  });
  prisma = new PrismaClient({ adapter });
  if (true)
    globalForPrisma.prisma = prisma;
});

// src/app.ts
import cookieParser from "cookie-parser";
import express2 from "express";
import helmet from "helmet";
import qs from "qs";

// src/config/cors.ts
import createCors from "cors";

// src/config/env.ts
import dotenv from "dotenv";
import status from "http-status";
import path from "path";

// src/shared/errors/appError.ts
class AppError extends Error {
  statusCode;
  isOperational;
  constructor(statusCode, message, isOperational = true, stack) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

// src/config/env.ts
dotenv.config({ path: path.join(process.cwd(), ".env") });
var parsePositiveInt = (value, fallback) => {
  const parsed = parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};
var parseCommissionPercent = (value) => {
  if (!value)
    return 10;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    throw new AppError(status.INTERNAL_SERVER_ERROR, "PLATFORM_COMMISSION_PERCENT must be a number between 0 and 100.");
  }
  return parsed;
};
var isPlaceholder = (value) => !value || value.startsWith("your_");
var PROD_BACKEND_URL = "https://opperd-server-one.vercel.app";
var PROD_FRONTEND_URL = "https://opperd.com";
var isProd = !!process.env.VERCEL;
var missingEnvVars = [];
var criticalEnvVars = [
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "ACCESS_TOKEN_SECRET",
  "REFRESH_TOKEN_SECRET"
];
var loadEnvVars = () => {
  const requiredEnvVars = [
    "DATABASE_URL",
    "BETTER_AUTH_SECRET",
    "ACCESS_TOKEN_SECRET",
    "REFRESH_TOKEN_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "EMAIL_SENDER_SMTP_USER",
    "EMAIL_SENDER_SMTP_PASS"
  ];
  requiredEnvVars.forEach((varName) => {
    if (isPlaceholder(process.env[varName])) {
      missingEnvVars.push(varName);
    }
  });
  if (missingEnvVars.length > 0) {
    console.warn(`[env] Missing environment variables: ${missingEnvVars.join(", ")}`);
  }
  const backendUrl = process.env.APP_URL || (isProd ? PROD_BACKEND_URL : "http://localhost:5000");
  const frontendUrl = process.env.FRONTEND_URL || (isProd ? PROD_FRONTEND_URL : "http://localhost:3000");
  return {
    NODE_ENV: "development",
    PORT: process.env.PORT || "5000",
    APP_NAME: process.env.APP_NAME ?? "Opperd",
    APP_URL: backendUrl,
    DATABASE_URL: process.env.DATABASE_URL || "",
    FRONTEND_URL: frontendUrl,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || backendUrl,
    BETTER_AUTH_SECRET: isPlaceholder(process.env.BETTER_AUTH_SECRET) ? "opperd-missing-env-placeholder-secret-not-for-production" : process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN: process.env.BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN || "1d",
    BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE: process.env.BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE || "1d",
    ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET || "",
    ACCESS_TOKEN_EXPIRES_IN: process.env.ACCESS_TOKEN_EXPIRES_IN || "1d",
    REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET || "",
    REFRESH_TOKEN_EXPIRES_IN: process.env.REFRESH_TOKEN_EXPIRES_IN || "7d",
    GOOGLE_CLIENT_ID: isPlaceholder(process.env.GOOGLE_CLIENT_ID) ? "" : process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: isPlaceholder(process.env.GOOGLE_CLIENT_SECRET) ? "" : process.env.GOOGLE_CLIENT_SECRET,
    GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL || `${backendUrl}/api/auth/callback/google`,
    EMAIL_SENDER: {
      SMTP_USER: process.env.EMAIL_SENDER_SMTP_USER || "",
      SMTP_PASS: process.env.EMAIL_SENDER_SMTP_PASS || "",
      SMTP_HOST: process.env.EMAIL_SENDER_SMTP_HOST || "smtp.gmail.com",
      SMTP_PORT: process.env.EMAIL_SENDER_SMTP_PORT || "465",
      SMTP_FROM: process.env.EMAIL_SENDER_SMTP_FROM || process.env.EMAIL_SENDER_SMTP_USER || ""
    },
    CLOUDINARY: {
      CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME ?? "",
      CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY ?? "",
      CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET ?? "",
      CLOUDINARY_UPLOAD_PRESET: process.env.CLOUDINARY_UPLOAD_PRESET ?? ""
    },
    RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS || "900000",
    RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS || "3000",
    PLATFORM_COMMISSION_PERCENT: parseCommissionPercent(process.env.PLATFORM_COMMISSION_PERCENT),
    REDIS_URL: process.env.REDIS_URL || undefined,
    CACHE_TTL_SECONDS: parsePositiveInt(process.env.CACHE_TTL_SECONDS, 60),
    MEDIA_MAX_FILE_SIZE_MB: parsePositiveInt(process.env.MEDIA_MAX_FILE_SIZE_MB, 5),
    MEDIA_MAX_FILES: parsePositiveInt(process.env.MEDIA_MAX_FILES, 10)
  };
};
var envVars = loadEnvVars();

// src/config/cors.ts
var origin = [
  envVars.FRONTEND_URL,
  "https://opperd.com",
  "https://www.opperd.com",
  "http://localhost:3000"
];
var cors = createCors({
  origin,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
});

// src/config/logger.ts
import morgan from "morgan";
var httpLogger = envVars.NODE_ENV === "production" ? morgan("combined", { skip: (_req, res) => res.statusCode < 400 }) : morgan("dev");
var logger = {
  error: (...args) => {
    console.error(`[ERROR] ${new Date().toISOString()}`, ...args);
  },
  info: console.info,
  warn: console.warn
};

// src/routes/index.ts
import { Router as Router16 } from "express";

// src/modules/auth/auth.route.ts
import { Role as Role5 } from "@prisma/client";
import { Router } from "express";

// src/modules/auth/auth.controller.ts
import status5 from "http-status";

// src/shared/utils/cookie.ts
var setCookie = (res, key, value, options) => {
  res.cookie(key, value, options);
};
var getCookie = (req, key) => {
  return req.cookies[key];
};
var clearCookie = (res, key, options) => {
  res.clearCookie(key, options);
};
var cookieUtils = {
  setCookie,
  getCookie,
  clearCookie
};

// src/shared/utils/jwt.ts
import jwt from "jsonwebtoken";
var createToken = (payload, secret, { expiresIn }) => {
  const token = jwt.sign(payload, secret, { expiresIn });
  return token;
};
var verifyToken = (token, secret) => {
  try {
    const decoded = jwt.verify(token, secret);
    return {
      success: true,
      data: decoded
    };
  } catch (error) {
    const isExpired = error instanceof jwt.TokenExpiredError;
    return {
      success: false,
      message: isExpired ? "Token has expired" : error instanceof Error ? error.message : "Unknown error",
      error,
      code: isExpired ? "TOKEN_EXPIRED" : "TOKEN_INVALID"
    };
  }
};
var jwtUtils = {
  createToken,
  verifyToken
};

// src/shared/utils/token.ts
var getAccessToken = (payload) => {
  const accessToken = jwtUtils.createToken(payload, envVars.ACCESS_TOKEN_SECRET, { expiresIn: envVars.ACCESS_TOKEN_EXPIRES_IN });
  return accessToken;
};
var getRefreshToken = (payload) => {
  const refreshToken = jwtUtils.createToken(payload, envVars.REFRESH_TOKEN_SECRET, { expiresIn: envVars.REFRESH_TOKEN_EXPIRES_IN });
  return refreshToken;
};
var setAccessTokenCookie = (res, token) => {
  cookieUtils.setCookie(res, "accessToken", token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: 60 * 60 * 24 * 1000
  });
};
var setRefreshTokenCookie = (res, token) => {
  cookieUtils.setCookie(res, "refreshToken", token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: 60 * 60 * 24 * 1000 * 7
  });
};
var setBetterAuthSessionCookie = (res, token) => {
  cookieUtils.setCookie(res, "better-auth.session_token", token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: 60 * 60 * 24 * 1000
  });
};
var setAuthCookies = (res, tokens) => {
  setAccessTokenCookie(res, tokens.accessToken);
  setRefreshTokenCookie(res, tokens.refreshToken);
  setBetterAuthSessionCookie(res, tokens.sessionToken);
};
var tokenUtils = {
  getAccessToken,
  getRefreshToken,
  setAccessTokenCookie,
  setRefreshTokenCookie,
  setBetterAuthSessionCookie,
  setAuthCookies
};

// src/modules/auth/auth.service.ts
import status4 from "http-status";
init_prisma();

// src/lib/auth.ts
import { betterAuth } from "better-auth";
import { bearer, emailOTP } from "better-auth/plugins";
import { Role, UserStatus } from "@prisma/client";

// src/shared/utils/email.ts
import ejs from "ejs";
import status2 from "http-status";
import nodemailer from "nodemailer";
import fs from "fs";
import path2 from "path";
var transporter = nodemailer.createTransport({
  host: envVars.EMAIL_SENDER.SMTP_HOST,
  secure: Number(envVars.EMAIL_SENDER.SMTP_PORT) === 465,
  auth: {
    user: envVars.EMAIL_SENDER.SMTP_USER,
    pass: envVars.EMAIL_SENDER.SMTP_PASS
  },
  port: Number(envVars.EMAIL_SENDER.SMTP_PORT),
  pool: true,
  maxConnections: 3,
  connectionTimeout: 1e4,
  greetingTimeout: 1e4,
  socketTimeout: 20000
});
var sendEmail = async ({
  subject,
  templateData,
  templateName,
  to,
  attachments
}) => {
  try {
    const templateCandidates = [
      path2.resolve(process.cwd(), `src/templates/${templateName}.ejs`),
      path2.resolve(process.cwd(), `server/src/templates/${templateName}.ejs`)
    ];
    const templatePath = templateCandidates.find((candidate) => fs.existsSync(candidate));
    const td = templateData;
    const expiresVal = td && Object.prototype.hasOwnProperty.call(td, "expiresInMinutes") ? td["expiresInMinutes"] : undefined;
    const expiresInMinutes = typeof expiresVal === "number" ? expiresVal : 5;
    const templateDataWithDefaults = {
      appName: envVars.APP_NAME ?? "Your App",
      supportEmail: envVars.EMAIL_SENDER.SMTP_FROM ?? "support@example.com",
      year: new Date().getFullYear(),
      expiresInMinutes,
      ...td
    };
    const html = templatePath ? await ejs.renderFile(templatePath, templateDataWithDefaults) : `<p>Hi ${String(templateDataWithDefaults.userName ?? "there")},</p><p>Your ${String(templateDataWithDefaults.appName)} verification code is <strong>${String(templateDataWithDefaults.otp ?? "")}</strong>. It expires in ${expiresInMinutes} minutes.</p>`;
    await transporter.sendMail({
      from: envVars.EMAIL_SENDER.SMTP_FROM,
      to,
      subject,
      html,
      attachments: attachments?.map((attachment) => ({
        filename: attachment.filename,
        content: attachment.content,
        contentType: attachment.contentType
      }))
    });
  } catch (error) {
    console.error(`Failed to send email to ${to}:`, error instanceof Error ? error.message : error);
    throw new AppError(status2.INTERNAL_SERVER_ERROR, `Failed to send email to ${to}`);
  }
};

// src/lib/auth.ts
init_prisma();
import { prismaAdapter } from "better-auth/adapters/prisma";
var auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql"
  }),
  baseURL: envVars.BETTER_AUTH_URL,
  secret: envVars.BETTER_AUTH_SECRET,
  trustedOrigins: [
    envVars.APP_URL,
    envVars.FRONTEND_URL,
    envVars.BETTER_AUTH_URL,
    "http://localhost:3000"
  ],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true
  },
  socialProviders: {
    google: {
      clientId: envVars.GOOGLE_CLIENT_ID,
      clientSecret: envVars.GOOGLE_CLIENT_SECRET,
      accessType: "offline",
      prompt: "select_account consent",
      mapProfileToUser: () => {
        return {
          role: Role.CUSTOMER,
          status: UserStatus.ACTIVE,
          needPasswordChange: false,
          emailVerified: true,
          isDeleted: false,
          deletedAt: null
        };
      }
    }
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: Role.CUSTOMER
      },
      status: {
        type: "string",
        required: true,
        defaultValue: UserStatus.ACTIVE
      },
      needPasswordChange: {
        type: "boolean",
        required: true,
        defaultValue: false
      },
      isDeleted: {
        type: "boolean",
        required: true,
        defaultValue: false
      },
      deletedAt: {
        type: "date",
        required: false,
        defaultValue: null
      },
      image: {
        type: "string",
        required: false,
        defaultValue: null
      }
    }
  },
  plugins: [
    bearer(),
    emailOTP({
      overrideDefaultEmailVerification: true,
      async sendVerificationOTP({ email, otp, type }) {
        if (type === "email-verification") {
          const user = await prisma.user.findUnique({
            where: { email },
            select: { name: true, emailVerified: true }
          });
          if (!user) {
            console.error(`User with email ${email} not found. Cannot send verification OTP.`);
            return;
          }
          if (user && !user.emailVerified) {
            sendEmail({
              to: email,
              subject: "Verify your email",
              templateName: "otp",
              templateData: {
                userName: user.name,
                appName: envVars.APP_NAME,
                otp
              }
            }).catch((error) => console.error("OTP email send failed:", error?.message ?? error));
          }
        } else if (type === "forget-password") {
          const user = await prisma.user.findUnique({
            where: { email },
            select: { name: true, emailVerified: true }
          });
          if (user) {
            sendEmail({
              to: email,
              subject: "Password Reset OTP",
              templateName: "otp",
              templateData: {
                userName: user.name,
                appName: envVars.APP_NAME,
                otp
              }
            }).catch((error) => console.error("OTP email send failed:", error?.message ?? error));
          }
        }
      },
      expiresIn: 5 * 60,
      otpLength: 6
    })
  ],
  session: {
    expiresIn: 60 * 60 * 60 * 24,
    updateAge: 60 * 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 60 * 60 * 24
    }
  },
  redirectURLs: {
    signIn: `${envVars.BETTER_AUTH_URL}/api/v1/auth/google/success`
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ["x-forwarded-for"]
    },
    useSecureCookies: envVars.NODE_ENV === "production",
    cookies: {
      state: {
        attributes: {
          sameSite: envVars.NODE_ENV === "production" ? "none" : "lax",
          secure: envVars.NODE_ENV === "production",
          httpOnly: true,
          path: "/"
        }
      },
      sessionToken: {
        attributes: {
          sameSite: envVars.NODE_ENV === "production" ? "none" : "lax",
          secure: envVars.NODE_ENV === "production",
          httpOnly: true,
          path: "/"
        }
      }
    }
  }
});

// src/modules/auth/auth.service.ts
import { AuthProvider, Role as Role3, UserStatus as UserStatus2 } from "@prisma/client";
import path3 from "path";
import ejs2 from "ejs";

// src/lib/transporter.ts
import nodemailer2 from "nodemailer";
var transporter2 = nodemailer2.createTransport({
  service: "gmail",
  auth: {
    user: envVars.EMAIL_SENDER.SMTP_USER,
    pass: envVars.EMAIL_SENDER.SMTP_PASS
  }
});

// src/lib/googleAuth.ts
import { OAuth2Client } from "google-auth-library";
var googleClient = new OAuth2Client({
  clientId: envVars.GOOGLE_CLIENT_ID
});

// src/modules/notification/notification.service.ts
init_prisma();
import { Role as Role2 } from "@prisma/client";
var createNotifications = async (client, inputs) => {
  const unique = [...new Map(inputs.map((item) => [item.dedupeKey, item])).values()];
  if (!unique.length)
    return;
  await client.notification.createMany({
    data: unique,
    skipDuplicates: true
  });
};
var notifyUsers = async (inputs) => {
  try {
    await createNotifications(prisma, inputs);
  } catch (error) {
    console.error("Notification create failed", error);
  }
};
var getNotifications = async (userId, query = {}) => {
  const rawLimit = Number(query.limit ?? 20);
  const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, Math.floor(rawLimit))) : 20;
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        link: true,
        readAt: true,
        createdAt: true
      }
    }),
    prisma.notification.count({ where: { userId, readAt: null } })
  ]);
  return { notifications, unreadCount };
};
var getUnreadCount = async (userId) => ({
  unreadCount: await prisma.notification.count({
    where: { userId, readAt: null }
  })
});
var markRead = async (userId, id) => {
  const result = await prisma.notification.updateMany({
    where: { id, userId, readAt: null },
    data: { readAt: new Date }
  });
  return { updated: result.count, ...await getUnreadCount(userId) };
};
var markAllRead = async (userId) => {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date }
  });
  return { updated: result.count, unreadCount: 0 };
};
var notificationService = {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead
};
var adminIdsCache = null;
var getAdminIds = async () => {
  if (adminIdsCache && Date.now() - adminIdsCache.at < 60000) {
    return adminIdsCache.ids;
  }
  const admins = await prisma.user.findMany({
    where: {
      role: { in: [Role2.SUPER_ADMIN, Role2.CX_ADMIN] },
      isDeleted: false,
      deactivatedAt: null
    },
    select: { id: true }
  });
  adminIdsCache = { ids: admins.map((admin) => admin.id), at: Date.now() };
  return adminIdsCache.ids;
};
var notifyAdmins = async (input) => {
  try {
    const admins = (await getAdminIds()).map((id) => ({ id }));
    await createNotifications(prisma, admins.map((admin) => ({
      ...input,
      userId: admin.id,
      dedupeKey: `${input.dedupeKey}:admin:${admin.id}`
    })));
  } catch (error) {
    console.error("Admin notification create failed", error);
  }
};
var notifyAllUsers = async (input, options = {}) => {
  try {
    let cursor;
    for (;; ) {
      const users = await prisma.user.findMany({
        where: {
          isDeleted: false,
          deactivatedAt: null,
          ...options.promotionsOnly ? { notifyPromotions: true } : {}
        },
        select: { id: true },
        orderBy: { id: "asc" },
        take: 1000,
        ...cursor ? { cursor: { id: cursor }, skip: 1 } : {}
      });
      if (!users.length)
        break;
      await createNotifications(prisma, users.map((user) => ({
        ...input,
        userId: user.id,
        dedupeKey: `${input.dedupeKey}:user:${user.id}`
      })));
      cursor = users[users.length - 1].id;
      if (users.length < 1000)
        break;
    }
  } catch (error) {
    console.error("Broadcast notification create failed", error);
  }
};

// src/modules/seller/seller.service.ts
init_prisma();
import status3 from "http-status";
import {
  OrderStatus,
  PayoutRequestStatus,
  ProductStatus,
  SellerEarningStatus,
  SellerKycStatus,
  SellerPayoutMethod,
  SellerStatus
} from "@prisma/client";
var clean = (value) => {
  if (typeof value !== "string")
    return;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};
var validateSellerPayload = (payload) => {
  const data = {
    shopName: clean(payload?.shopName),
    phone: clean(payload?.phone),
    payoutMethod: clean(payload?.payoutMethod),
    bkashNumber: clean(payload?.bkashNumber),
    bankName: clean(payload?.bankName),
    bankAccountName: clean(payload?.bankAccountName),
    bankAccountNumber: clean(payload?.bankAccountNumber),
    address: clean(payload?.address),
    city: clean(payload?.city),
    country: clean(payload?.country),
    nidNumber: clean(payload?.nidNumber),
    nidCardUrl: clean(payload?.nidCardUrl),
    tradeLicenseNumber: clean(payload?.tradeLicenseNumber),
    tradeLicenseDocUrl: clean(payload?.tradeLicenseDocUrl)
  };
  if (!data.shopName) {
    throw new AppError(status3.BAD_REQUEST, "Shop name is required");
  }
  if (!data.phone) {
    throw new AppError(status3.BAD_REQUEST, "Phone number is required");
  }
  if (!data.address) {
    throw new AppError(status3.BAD_REQUEST, "Address is required");
  }
  if (!data.nidNumber) {
    throw new AppError(status3.BAD_REQUEST, "NID number is required to create a seller account");
  }
  if (!data.nidCardUrl) {
    throw new AppError(status3.BAD_REQUEST, "NID card image is required to create a seller account");
  }
  if (Boolean(data.tradeLicenseNumber) !== Boolean(data.tradeLicenseDocUrl)) {
    throw new AppError(status3.BAD_REQUEST, "Both trade license number and document are required for Verified Seller KYC. You can add them later from seller settings.");
  }
  if (data.payoutMethod !== SellerPayoutMethod.BKASH && data.payoutMethod !== SellerPayoutMethod.BANK) {
    throw new AppError(status3.BAD_REQUEST, "Payout method must be BKASH or BANK");
  }
  if (data.payoutMethod === SellerPayoutMethod.BKASH && !data.bkashNumber) {
    throw new AppError(status3.BAD_REQUEST, "bKash number is required for bKash payout");
  }
  if (data.payoutMethod === SellerPayoutMethod.BANK) {
    if (!data.bankName || !data.bankAccountName || !data.bankAccountNumber) {
      throw new AppError(status3.BAD_REQUEST, "Bank name, account name and account number are required for bank payout");
    }
  }
  return data;
};
var kycStatusForDocuments = (data) => data.tradeLicenseNumber && data.tradeLicenseDocUrl ? SellerKycStatus.PENDING : SellerKycStatus.NID_SUBMITTED;
var notifySellerCreated = async (userId, shopName) => {
  await notifyUsers([
    {
      userId,
      type: "SELLER_CREATED",
      title: "Seller account created",
      message: `Your free seller account "${shopName}" is active. You can post products now.`,
      link: "/dashboard/seller",
      dedupeKey: `seller:${userId}:created:seller`
    }
  ]);
  await notifyAdmins({
    type: "NEW_SELLER",
    title: "New seller",
    message: `A new seller account "${shopName}" was just created.`,
    link: "/sellers",
    dedupeKey: `seller:${userId}:created`
  });
};
var createSellerProfile = async (userId, payload) => {
  const data = validateSellerPayload(payload);
  const existing = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: { id: true }
  });
  if (existing) {
    throw new AppError(status3.CONFLICT, "Seller account already exists");
  }
  const profile = await prisma.sellerProfile.create({
    data: {
      userId,
      ...data,
      bkashNumber: data.payoutMethod === SellerPayoutMethod.BKASH ? data.bkashNumber : null,
      bankName: data.payoutMethod === SellerPayoutMethod.BANK ? data.bankName : null,
      bankAccountName: data.payoutMethod === SellerPayoutMethod.BANK ? data.bankAccountName : null,
      bankAccountNumber: data.payoutMethod === SellerPayoutMethod.BANK ? data.bankAccountNumber : null,
      city: data.city ?? null,
      country: data.country ?? null,
      tradeLicenseNumber: data.tradeLicenseNumber ?? null,
      tradeLicenseDocUrl: data.tradeLicenseDocUrl ?? null,
      status: SellerStatus.ACTIVE,
      kycStatus: kycStatusForDocuments(data)
    }
  });
  await notifySellerCreated(userId, profile.shopName);
  return profile;
};
var getMyProfile = async (userId) => {
  const profile = await prisma.sellerProfile.findUnique({
    where: { userId }
  });
  return { profile };
};
var updateMyProfile = async (userId, payload) => {
  const existing = await prisma.sellerProfile.findUnique({
    where: { userId }
  });
  if (!existing) {
    throw new AppError(status3.NOT_FOUND, "Seller account not found");
  }
  const merged = {
    shopName: payload?.shopName ?? existing.shopName,
    phone: payload?.phone ?? existing.phone,
    payoutMethod: payload?.payoutMethod ?? existing.payoutMethod,
    bkashNumber: payload?.bkashNumber ?? existing.bkashNumber ?? undefined,
    bankName: payload?.bankName ?? existing.bankName ?? undefined,
    bankAccountName: payload?.bankAccountName ?? existing.bankAccountName ?? undefined,
    bankAccountNumber: payload?.bankAccountNumber ?? existing.bankAccountNumber ?? undefined,
    address: payload?.address ?? existing.address,
    city: payload?.city ?? existing.city ?? undefined,
    country: payload?.country ?? existing.country ?? undefined,
    nidNumber: payload?.nidNumber ?? existing.nidNumber,
    nidCardUrl: payload?.nidCardUrl ?? existing.nidCardUrl,
    tradeLicenseNumber: payload?.tradeLicenseNumber ?? existing.tradeLicenseNumber ?? undefined,
    tradeLicenseDocUrl: payload?.tradeLicenseDocUrl ?? existing.tradeLicenseDocUrl ?? undefined
  };
  const data = validateSellerPayload(merged);
  const documentChanged = data.nidNumber !== existing.nidNumber || data.nidCardUrl !== existing.nidCardUrl || (data.tradeLicenseNumber ?? null) !== existing.tradeLicenseNumber || (data.tradeLicenseDocUrl ?? null) !== existing.tradeLicenseDocUrl;
  const profile = await prisma.sellerProfile.update({
    where: { userId },
    data: {
      ...data,
      bkashNumber: data.payoutMethod === SellerPayoutMethod.BKASH ? data.bkashNumber : null,
      bankName: data.payoutMethod === SellerPayoutMethod.BANK ? data.bankName : null,
      bankAccountName: data.payoutMethod === SellerPayoutMethod.BANK ? data.bankAccountName : null,
      bankAccountNumber: data.payoutMethod === SellerPayoutMethod.BANK ? data.bankAccountNumber : null,
      city: data.city ?? null,
      country: data.country ?? null,
      tradeLicenseNumber: data.tradeLicenseNumber ?? null,
      tradeLicenseDocUrl: data.tradeLicenseDocUrl ?? null,
      ...documentChanged || existing.kycStatus === SellerKycStatus.VERIFIED && kycStatusForDocuments(data) !== SellerKycStatus.PENDING ? { kycStatus: kycStatusForDocuments(data), kycNote: null } : {}
    }
  });
  return { profile };
};
var submitKyc = async (userId, payload) => {
  const existing = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: { id: true, shopName: true }
  });
  if (!existing) {
    throw new AppError(status3.NOT_FOUND, "Create a seller account before submitting KYC");
  }
  const tradeLicenseNumber = clean(payload?.tradeLicenseNumber);
  const tradeLicenseDocUrl = clean(payload?.tradeLicenseDocUrl);
  if (!tradeLicenseNumber) {
    throw new AppError(status3.BAD_REQUEST, "Trade license number is required");
  }
  if (!tradeLicenseDocUrl) {
    throw new AppError(status3.BAD_REQUEST, "Trade license document is required");
  }
  const profile = await prisma.sellerProfile.update({
    where: { userId },
    data: {
      tradeLicenseNumber,
      tradeLicenseDocUrl,
      kycStatus: SellerKycStatus.PENDING,
      kycNote: null
    }
  });
  await notifyAdmins({
    type: "KYC_SUBMITTED",
    title: "KYC submitted",
    message: `Seller "${existing.shopName}" submitted trade license for KYC review.`,
    link: "/sellers",
    dedupeKey: `seller:${userId}:kyc:${Date.now()}`
  });
  return { profile };
};
var toNumber = (value) => value ? Number(value.toString()) : 0;
var round2 = (value) => Math.round(value * 100) / 100;
var getAvailableBalance = async (userId) => {
  const [available, payouts] = await Promise.all([
    prisma.sellerEarning.aggregate({
      where: { sellerId: userId, status: SellerEarningStatus.AVAILABLE },
      _sum: { sellerAmount: true }
    }),
    prisma.payoutRequest.aggregate({
      where: {
        sellerId: userId,
        status: {
          in: [
            PayoutRequestStatus.PENDING,
            PayoutRequestStatus.APPROVED,
            PayoutRequestStatus.PAID
          ]
        }
      },
      _sum: { amount: true }
    })
  ]);
  return Math.max(0, round2(toNumber(available._sum.sellerAmount) - toNumber(payouts._sum.amount)));
};
var getDashboard = async (userId) => {
  const [
    profile,
    totalProducts,
    activeProducts,
    soldCount,
    earningByStatus,
    availableBalance,
    products,
    soldOrders,
    earnings,
    payoutRequests
  ] = await Promise.all([
    prisma.sellerProfile.findUnique({ where: { userId } }),
    prisma.product.count({ where: { sellerId: userId, isDeleted: false } }),
    prisma.product.count({
      where: { sellerId: userId, isDeleted: false, status: ProductStatus.ACTIVE }
    }),
    prisma.orderItem.count({
      where: { sellerId: userId, order: { status: { not: OrderStatus.CANCELLED } } }
    }),
    prisma.sellerEarning.groupBy({
      by: ["status"],
      where: { sellerId: userId },
      _sum: { sellerAmount: true }
    }),
    getAvailableBalance(userId),
    prisma.product.findMany({
      where: { sellerId: userId, isDeleted: false },
      orderBy: { createdAt: "desc" },
      take: 50
    }),
    prisma.orderItem.findMany({
      where: { sellerId: userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        order: {
          select: {
            id: true,
            status: true,
            currency: true,
            createdAt: true,
            updatedAt: true,
            paidAt: true,
            statusHistory: {
              select: { status: true, createdAt: true },
              orderBy: { createdAt: "asc" }
            },
            payments: { select: { status: true, refundedAt: true } }
          }
        }
      }
    }),
    prisma.sellerEarning.findMany({
      where: { sellerId: userId },
      orderBy: { createdAt: "desc" },
      take: 50
    }),
    prisma.payoutRequest.findMany({
      where: { sellerId: userId },
      orderBy: { createdAt: "desc" },
      take: 50
    })
  ]);
  const sumFor = (earningStatus) => toNumber(earningByStatus.find((row) => row.status === earningStatus)?._sum.sellerAmount);
  const pendingEarning = sumFor(SellerEarningStatus.PENDING);
  const availableEarning = sumFor(SellerEarningStatus.AVAILABLE);
  const totalEarning = round2(pendingEarning + availableEarning + sumFor(SellerEarningStatus.PAID));
  return {
    profile,
    stats: {
      totalProducts,
      activeProducts,
      soldCount,
      totalEarning,
      pendingEarning: round2(pendingEarning),
      availableEarning: round2(availableEarning),
      availableBalance
    },
    products: products.map((product) => ({
      ...product,
      price: toNumber(product.price)
    })),
    soldOrders: soldOrders.map((item) => ({
      ...item,
      unitPrice: toNumber(item.unitPrice),
      totalPrice: toNumber(item.totalPrice)
    })),
    earnings: earnings.map((earning) => ({
      ...earning,
      grossAmount: toNumber(earning.grossAmount),
      commissionPercent: toNumber(earning.commissionPercent),
      commissionAmount: toNumber(earning.commissionAmount),
      sellerAmount: toNumber(earning.sellerAmount)
    })),
    payoutRequests: payoutRequests.map((request) => ({
      ...request,
      amount: toNumber(request.amount)
    }))
  };
};
var createPayoutRequest = async (userId, payload) => {
  const profile = await prisma.sellerProfile.findUnique({
    where: { userId }
  });
  if (!profile) {
    throw new AppError(status3.BAD_REQUEST, "Create a seller account before requesting a payout");
  }
  if (profile.status !== SellerStatus.ACTIVE) {
    throw new AppError(status3.BAD_REQUEST, "Your seller account is suspended. Payout requests are not allowed.");
  }
  const amount = round2(Number(payload?.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError(status3.BAD_REQUEST, "Payout amount must be greater than 0");
  }
  const availableBalance = await getAvailableBalance(userId);
  if (amount > availableBalance) {
    throw new AppError(status3.BAD_REQUEST, `Payout amount exceeds your available balance of ${availableBalance}`);
  }
  const method = profile.payoutMethod === SellerPayoutMethod.BKASH ? `BKASH:${profile.bkashNumber}` : `BANK:${profile.bankName} - ${profile.bankAccountName} - ${profile.bankAccountNumber}`;
  const request = await prisma.payoutRequest.create({
    data: { sellerId: userId, amount, method }
  });
  await notifyUsers([
    {
      userId,
      type: "PAYOUT_REQUESTED",
      title: "Payout requested",
      message: `Your payout request of ${amount} BDT has been submitted.`,
      link: "/dashboard/seller",
      dedupeKey: `payout:${request.id}:requested:seller`
    }
  ]);
  await notifyAdmins({
    type: "PAYOUT_REQUESTED",
    title: "New payout request",
    message: `Seller "${profile.shopName}" requested a payout of ${amount} BDT.`,
    link: "/sellers",
    dedupeKey: `payout:${request.id}:requested`
  });
  return {
    payoutRequest: { ...request, amount: toNumber(request.amount) },
    availableBalance: round2(availableBalance - amount)
  };
};
var getAdminList = async () => {
  const [profiles, earningTotals, pendingPayouts, payoutRequests] = await Promise.all([
    prisma.sellerProfile.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            _count: {
              select: { products: { where: { isDeleted: false } } }
            }
          }
        }
      }
    }),
    prisma.sellerEarning.groupBy({
      by: ["sellerId"],
      where: { status: { not: SellerEarningStatus.CANCELLED } },
      _sum: { sellerAmount: true }
    }),
    prisma.payoutRequest.groupBy({
      by: ["sellerId"],
      where: { status: PayoutRequestStatus.PENDING },
      _count: { _all: true }
    }),
    prisma.payoutRequest.findMany({
      where: {
        status: {
          in: [PayoutRequestStatus.PENDING, PayoutRequestStatus.APPROVED]
        }
      },
      orderBy: { createdAt: "desc" },
      take: 100
    })
  ]);
  const earningMap = new Map(earningTotals.map((row) => [row.sellerId, toNumber(row._sum.sellerAmount)]));
  const pendingMap = new Map(pendingPayouts.map((row) => [row.sellerId, row._count._all]));
  const payoutsBySeller = new Map;
  for (const request of payoutRequests) {
    const list = payoutsBySeller.get(request.sellerId) ?? [];
    list.push(request);
    payoutsBySeller.set(request.sellerId, list);
  }
  const sellers = profiles.map((profile) => {
    const { user, ...rest } = profile;
    const { _count, ...userInfo } = user;
    return {
      ...rest,
      user: userInfo,
      productCount: _count.products,
      totalEarning: round2(earningMap.get(profile.userId) ?? 0),
      pendingPayouts: pendingMap.get(profile.userId) ?? 0,
      payoutRequests: (payoutsBySeller.get(profile.userId) ?? []).map((request) => ({ ...request, amount: toNumber(request.amount) }))
    };
  });
  return { sellers };
};
var findProfileByIdOrUserId = async (id) => {
  const profile = await prisma.sellerProfile.findFirst({
    where: { OR: [{ id }, { userId: id }] }
  });
  if (!profile) {
    throw new AppError(status3.NOT_FOUND, "Seller account not found");
  }
  return profile;
};
var updateSellerStatus = async (id, payload) => {
  const nextStatus = clean(payload?.status);
  if (nextStatus !== SellerStatus.ACTIVE && nextStatus !== SellerStatus.SUSPENDED) {
    throw new AppError(status3.BAD_REQUEST, "Status must be ACTIVE or SUSPENDED");
  }
  const existing = await findProfileByIdOrUserId(id);
  const profile = await prisma.sellerProfile.update({
    where: { id: existing.id },
    data: { status: nextStatus }
  });
  await notifyUsers([
    {
      userId: profile.userId,
      type: "SELLER_STATUS",
      title: nextStatus === SellerStatus.SUSPENDED ? "Seller account suspended" : "Seller account reactivated",
      message: nextStatus === SellerStatus.SUSPENDED ? "Your seller account has been suspended. Contact support for details." : "Your seller account is active again. You can post products now.",
      link: "/dashboard/seller",
      dedupeKey: `seller:${profile.userId}:status:${nextStatus}:${Date.now()}`
    }
  ]);
  return { profile };
};
var updateSellerKyc = async (id, payload) => {
  const nextStatus = clean(payload?.status);
  if (nextStatus !== SellerKycStatus.VERIFIED && nextStatus !== SellerKycStatus.REJECTED) {
    throw new AppError(status3.BAD_REQUEST, "KYC status must be VERIFIED or REJECTED");
  }
  const existing = await findProfileByIdOrUserId(id);
  if (nextStatus === SellerKycStatus.VERIFIED && (!existing.nidNumber || !existing.nidCardUrl || !existing.tradeLicenseNumber || !existing.tradeLicenseDocUrl)) {
    throw new AppError(status3.BAD_REQUEST, "Trade license number and document are required before a seller can be verified");
  }
  const profile = await prisma.sellerProfile.update({
    where: { id: existing.id },
    data: {
      kycStatus: nextStatus,
      kycNote: clean(payload?.note) ?? null
    }
  });
  await notifyUsers([
    {
      userId: profile.userId,
      type: "SELLER_KYC",
      title: nextStatus === SellerKycStatus.VERIFIED ? "KYC verified" : "KYC rejected",
      message: nextStatus === SellerKycStatus.VERIFIED ? "Your NID and trade license have been verified. You are now a Verified Seller." : `Your seller KYC was rejected.${profile.kycNote ? ` Reason: ${profile.kycNote}` : " Please resubmit your documents."}`,
      link: "/dashboard/seller",
      dedupeKey: `seller:${profile.userId}:kyc:${nextStatus}:${Date.now()}`
    }
  ]);
  return { profile };
};
var updatePayoutRequest = async (id, payload) => {
  const nextStatus = clean(payload?.status);
  if (nextStatus !== PayoutRequestStatus.APPROVED && nextStatus !== PayoutRequestStatus.REJECTED && nextStatus !== PayoutRequestStatus.PAID) {
    throw new AppError(status3.BAD_REQUEST, "Payout status must be APPROVED, REJECTED or PAID");
  }
  const existing = await prisma.payoutRequest.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(status3.NOT_FOUND, "Payout request not found");
  }
  const request = await prisma.payoutRequest.update({
    where: { id },
    data: {
      status: nextStatus,
      ...payload?.note !== undefined ? { note: clean(payload.note) ?? null } : {}
    }
  });
  const amount = toNumber(request.amount);
  const titleByStatus = {
    [PayoutRequestStatus.APPROVED]: "Payout approved",
    [PayoutRequestStatus.PAID]: "Payout paid",
    [PayoutRequestStatus.REJECTED]: "Payout rejected"
  };
  const messageByStatus = {
    [PayoutRequestStatus.APPROVED]: `Your payout request of ${amount} BDT has been approved.`,
    [PayoutRequestStatus.PAID]: `Your payout of ${amount} BDT has been paid.`,
    [PayoutRequestStatus.REJECTED]: `Your payout request of ${amount} BDT was rejected.${request.note ? ` Reason: ${request.note}` : ""}`
  };
  await notifyUsers([
    {
      userId: request.sellerId,
      type: "PAYOUT_STATUS",
      title: titleByStatus[nextStatus],
      message: messageByStatus[nextStatus],
      link: "/dashboard/seller",
      dedupeKey: `payout:${request.id}:status:${nextStatus}:${Date.now()}`
    }
  ]);
  return { payoutRequest: { ...request, amount } };
};
var sellerService = {
  getMyProfile,
  createSellerProfile,
  updateMyProfile,
  submitKyc,
  getDashboard,
  createPayoutRequest,
  getAdminList,
  updateSellerStatus,
  updateSellerKyc,
  updatePayoutRequest
};

// src/modules/auth/auth.service.ts
var buildTokenPayload = (user) => ({
  userId: user.id,
  role: user.role,
  name: user.name,
  email: user.email,
  status: user.status,
  isDeleted: user.isDeleted,
  emailVerified: user.emailVerified,
  tokenVersion: user.tokenVersion ?? 0
});
var notifyNewUser = async (user) => {
  await notifyUsers([
    {
      userId: user.id,
      type: "WELCOME",
      title: "Welcome to Opperd",
      message: "Your account is ready. Start buying and selling pre-loved products.",
      link: "/products",
      dedupeKey: `user:${user.id}:welcome`
    }
  ]);
  await notifyAdmins({
    type: "NEW_USER",
    title: "New user joined",
    message: `${user.name} just created an Opperd account.`,
    link: "/users",
    dedupeKey: `user:${user.id}:joined`
  });
};
var registerUser = async (payload) => {
  const { name, email, password, image, seller } = payload || {};
  if (seller) {
    validateSellerPayload(seller);
  }
  if (!name?.trim()) {
    throw new AppError(status4.BAD_REQUEST, "Name is required");
  }
  if (!email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(status4.BAD_REQUEST, "A valid email is required");
  }
  if (!password || password.length < 8) {
    throw new AppError(status4.BAD_REQUEST, "Password must be at least 8 characters");
  }
  if (email) {
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true }
    });
    if (existingUser) {
      throw new AppError(status4.CONFLICT, "Email already exists");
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
      }
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (/invalid email/i.test(msg)) {
      throw new AppError(status4.BAD_REQUEST, "A valid email is required");
    }
    if (/password/i.test(msg)) {
      throw new AppError(status4.BAD_REQUEST, msg);
    }
    if (/already exists|already registered/i.test(msg)) {
      throw new AppError(status4.CONFLICT, "Email already exists");
    }
    throw err;
  }
  if (!data.user) {
    throw new AppError(status4.BAD_REQUEST, "Failed to register user");
  }
  let sellerProfile = null;
  if (seller) {
    try {
      sellerProfile = await createSellerProfile(data.user.id, seller);
    } catch (error) {
      await prisma.user.delete({ where: { id: data.user.id } }).catch(() => {
        return;
      });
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
      sellerProfile
    };
  } catch (error) {
    await prisma.user.delete({
      where: {
        id: data.user.id
      }
    });
    throw error;
  }
};
var loginUser = async (payload, requestHeaders) => {
  const { email, password } = payload || {};
  if (!email?.trim() || !password) {
    throw new AppError(status4.BAD_REQUEST, "Email and password are required");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new AppError(status4.BAD_REQUEST, "A valid email is required");
  }
  let data;
  try {
    data = await auth.api.signInEmail({
      body: {
        email,
        password
      },
      headers: requestHeaders
    });
  } catch (err) {
    let msg = "";
    if (err instanceof Error)
      msg = err.message;
    else if (err && typeof err === "object") {
      try {
        msg = JSON.stringify(err);
      } catch {
        msg = String(err);
      }
    } else {
      msg = String(err);
    }
    if (msg.includes("Email not verified") || msg.toLowerCase().includes("email not verified")) {
      const needsVerification = { needsVerification: true, email };
      return needsVerification;
    }
    if (/^invalid email$/i.test(msg.trim()) || /invalid email format/i.test(msg)) {
      throw new AppError(status4.BAD_REQUEST, "A valid email is required");
    }
    if (msg.toLowerCase().includes("invalid email or password") || msg.toLowerCase().includes("invalid credentials") || msg.toLowerCase().includes("user not found")) {
      throw new AppError(status4.UNAUTHORIZED, "Invalid email or password");
    }
    throw err;
  }
  if (data.user.status === UserStatus2.BLOCKED) {
    throw new AppError(status4.FORBIDDEN, "User is blocked");
  }
  if (data.user.isDeleted || data.user.status === UserStatus2.DELETED) {
    throw new AppError(status4.NOT_FOUND, "User is deleted");
  }
  let dbUser = await prisma.user.findUnique({
    where: { id: data.user.id },
    select: {
      id: true,
      role: true,
      name: true,
      email: true,
      status: true,
      isDeleted: true,
      emailVerified: true,
      tokenVersion: true,
      deactivatedAt: true
    }
  });
  if (dbUser?.deactivatedAt) {
    dbUser = await prisma.user.update({
      where: { id: dbUser.id },
      data: { deactivatedAt: null }
    });
  }
  const token = buildTokenPayload(dbUser ?? data.user);
  const accessToken = tokenUtils.getAccessToken(token);
  const refreshToken = tokenUtils.getRefreshToken(token);
  return {
    ...data,
    accessToken,
    refreshToken
  };
};
var resendOTP = async (email) => {
  const isUserExist = await prisma.user.findUnique({ where: { email } });
  if (!isUserExist) {
    throw new AppError(status4.NOT_FOUND, "User not found");
  }
  if (isUserExist.emailVerified) {
    throw new AppError(status4.BAD_REQUEST, "Email already verified");
  }
  const existingVerification = await prisma.verification.findFirst({
    where: {
      identifier: email,
      expiresAt: {
        gt: new Date
      }
    }
  });
  if (existingVerification) {
    throw new AppError(status4.TOO_MANY_REQUESTS, "A verification email was already sent recently. Please check your inbox or try again later.");
  }
  try {
    await auth.api.sendVerificationOTP({
      body: { email, type: "email-verification" }
    });
  } catch (error) {
    console.error("Resend verification OTP failed:", error);
    throw new AppError(status4.INTERNAL_SERVER_ERROR, "Failed to resend verification OTP. Please try again later.");
  }
};
var getMe = async (user) => {
  const isUserExists = await prisma.user.findUnique({
    where: {
      id: user.id
    }
  });
  if (!isUserExists) {
    throw new AppError(status4.NOT_FOUND, "User not found");
  }
  return isUserExists;
};
var updateProfile = async (user, payload) => {
  const isUserExists = await prisma.user.findUnique({
    where: {
      id: user.id
    }
  });
  if (!isUserExists) {
    throw new AppError(status4.NOT_FOUND, "User not found");
  }
  if (isUserExists.isDeleted || isUserExists.status === UserStatus2.DELETED) {
    throw new AppError(status4.NOT_FOUND, "User not found");
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      name: payload.name || isUserExists.name,
      image: payload.image || isUserExists.image,
      updatedAt: new Date
    }
  });
  return updated;
};
var getNewToken = async (refreshToken, sessionToken) => {
  const isSessionTokenExists = await prisma.session.findUnique({
    where: {
      token: sessionToken
    },
    include: {
      user: true
    }
  });
  if (!isSessionTokenExists) {
    throw new AppError(status4.UNAUTHORIZED, "Invalid session token");
  }
  const verifiedRefreshToken = jwtUtils.verifyToken(refreshToken, envVars.REFRESH_TOKEN_SECRET);
  if (!verifiedRefreshToken.success && verifiedRefreshToken.error) {
    throw new AppError(status4.UNAUTHORIZED, "Invalid refresh token");
  }
  const data = verifiedRefreshToken.data;
  if (!data.userId || data.userId !== isSessionTokenExists.userId) {
    throw new AppError(status4.UNAUTHORIZED, "Invalid refresh token");
  }
  if (!isSessionTokenExists.user.emailVerified) {
    throw new AppError(status4.FORBIDDEN, "Email not verified. Please verify your email first.");
  }
  const payload = buildTokenPayload(isSessionTokenExists.user);
  const newAccessToken = tokenUtils.getAccessToken(payload);
  const newRefreshToken = tokenUtils.getRefreshToken(payload);
  const { token } = await prisma.session.update({
    where: {
      token: sessionToken
    },
    data: {
      token: sessionToken,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      updatedAt: new Date
    }
  });
  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    sessionToken: token
  };
};
var changePassword = async (payload, sessionToken) => {
  const session = await auth.api.getSession({
    headers: new Headers({
      Authorization: `Bearer ${sessionToken}`
    })
  });
  if (!session) {
    throw new AppError(status4.UNAUTHORIZED, "Invalid session token");
  }
  const { currentPassword, newPassword } = payload;
  const result = await auth.api.changePassword({
    body: {
      currentPassword,
      newPassword,
      revokeOtherSessions: true
    },
    headers: new Headers({
      Authorization: `Bearer ${sessionToken}`
    })
  });
  if (session.user.needPasswordChange) {
    await prisma.user.update({
      where: {
        id: session.user.id
      },
      data: {
        needPasswordChange: false
      }
    });
  }
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id }
  });
  const token = buildTokenPayload(dbUser ?? session.user);
  const accessToken = tokenUtils.getAccessToken(token);
  const refreshToken = tokenUtils.getRefreshToken(token);
  return {
    ...result,
    accessToken,
    refreshToken
  };
};
var logoutUser = async (sessionToken) => {
  if (!sessionToken)
    return { success: true };
  try {
    await prisma.session.deleteMany({ where: { token: sessionToken } });
  } catch {}
  try {
    return await auth.api.signOut({
      headers: new Headers({
        Authorization: `Bearer ${sessionToken}`
      })
    });
  } catch {
    return { success: true };
  }
};
var verifyEmail = async (email, otp) => {
  let result;
  try {
    result = await auth.api.verifyEmailOTP({
      body: {
        email,
        otp
      }
    });
  } catch {
    throw new AppError(status4.BAD_REQUEST, "Invalid or expired OTP. Please check the code or request a new one.");
  }
  if (result.status && !result.user.emailVerified) {
    await prisma.user.update({
      where: {
        email
      },
      data: {
        emailVerified: true
      }
    });
  }
};
var forgetPassword = async (email) => {
  const isUserExist = await prisma.user.findUnique({
    where: {
      email
    }
  });
  if (!isUserExist) {
    throw new AppError(status4.NOT_FOUND, "User not found");
  }
  if (!isUserExist.emailVerified) {
    throw new AppError(status4.BAD_REQUEST, "Email not verified");
  }
  if (isUserExist.isDeleted || isUserExist.status === "DELETED") {
    throw new AppError(status4.NOT_FOUND, "User not found");
  }
  await auth.api.requestPasswordResetEmailOTP({
    body: {
      email
    }
  });
};
var resetPassword = async (email, otp, newPassword) => {
  const isUserExist = await prisma.user.findUnique({
    where: {
      email
    }
  });
  if (!isUserExist) {
    throw new AppError(status4.NOT_FOUND, "User not found");
  }
  if (!isUserExist.emailVerified) {
    throw new AppError(status4.BAD_REQUEST, "Email not verified");
  }
  if (isUserExist.isDeleted || isUserExist.status === UserStatus2.DELETED) {
    throw new AppError(status4.NOT_FOUND, "User not found");
  }
  await auth.api.resetPasswordEmailOTP({
    body: {
      email,
      otp,
      password: newPassword
    }
  });
  if (isUserExist.needPasswordChange) {
    await prisma.user.update({
      where: {
        email
      },
      data: {
        needPasswordChange: false
      }
    });
  }
  await prisma.session.deleteMany({
    where: {
      userId: isUserExist.id
    }
  });
};
var googleLogin = async (payload) => {
  if (!envVars.GOOGLE_CLIENT_ID) {
    throw new AppError(status4.SERVICE_UNAVAILABLE, "Google login is not configured yet. Missing environment variable: GOOGLE_CLIENT_ID");
  }
  if (!payload?.idToken) {
    throw new AppError(status4.BAD_REQUEST, "Google idToken is required");
  }
  let googleIdTokenPayload = null;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: payload.idToken,
      audience: envVars.GOOGLE_CLIENT_ID
    });
    googleIdTokenPayload = ticket.getPayload();
  } catch (error) {
    throw new AppError(status4.UNAUTHORIZED, "Invalid Or Expired Google Id Token");
  }
  if (!googleIdTokenPayload) {
    throw new AppError(status4.UNAUTHORIZED, "Invalid Or Expired Google Id Token");
  }
  if (!googleIdTokenPayload.email) {
    throw new AppError(status4.BAD_REQUEST, "Google Email Not Found");
  }
  if (!googleIdTokenPayload.name) {
    throw new AppError(status4.BAD_REQUEST, "Google Email User Name Not Found");
  }
  const ifUserExistWithGoogleAuth = await prisma.user.findUnique({
    where: {
      email: googleIdTokenPayload.email,
      role: Role3.CUSTOMER,
      googleId: googleIdTokenPayload.sub
    }
  });
  let user = ifUserExistWithGoogleAuth;
  if (!ifUserExistWithGoogleAuth) {
    const ifUserExistWithCredentials = await prisma.user.findUnique({
      where: {
        email: googleIdTokenPayload.email,
        role: Role3.CUSTOMER,
        authProvider: AuthProvider.CREDENTIAL
      }
    });
    if (ifUserExistWithCredentials) {
      if (!ifUserExistWithCredentials.emailVerified) {
        throw new AppError(status4.FORBIDDEN, "Email Not Verified");
      }
      if (ifUserExistWithCredentials.status === UserStatus2.BLOCKED) {
        throw new AppError(status4.FORBIDDEN, "User Is Blocked");
      }
      if (ifUserExistWithCredentials.isDeleted || ifUserExistWithCredentials.status === UserStatus2.DELETED) {
        throw new AppError(status4.FORBIDDEN, "User Is Deleted");
      }
      user = await prisma.user.update({
        where: { id: ifUserExistWithCredentials.id },
        data: { googleId: googleIdTokenPayload.sub }
      });
    } else {
      user = await prisma.user.create({
        data: {
          name: googleIdTokenPayload.name,
          email: googleIdTokenPayload.email,
          image: googleIdTokenPayload.picture || "",
          role: Role3.CUSTOMER,
          googleId: googleIdTokenPayload.sub,
          authProvider: AuthProvider.GOOGLE,
          emailVerified: true
        }
      });
      await notifyNewUser(user);
      const newUser = user;
      (async () => {
        try {
          const templatePath = path3.join(process.cwd(), "src/app/templates/user-welcome-email.ejs");
          const html = await ejs2.renderFile(templatePath, {
            name: newUser.name
          });
          await transporter2.sendMail({
            from: envVars.EMAIL_SENDER.SMTP_FROM,
            to: newUser.email,
            subject: "Welcome To Opperd/ecom",
            html
          });
        } catch (err) {
          console.error("Welcome email failed", err);
        }
      })();
    }
  }
  if (!user) {
    throw new AppError(status4.NOT_FOUND, "User Not Found");
  }
  if (user.status === UserStatus2.BLOCKED) {
    throw new AppError(status4.FORBIDDEN, "User Is Blocked");
  }
  if (user.isDeleted || user.status === UserStatus2.DELETED) {
    throw new AppError(status4.FORBIDDEN, "User Is Deleted");
  }
  if (user.deactivatedAt) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { deactivatedAt: null }
    });
  }
  const tokenPayload = buildTokenPayload(user);
  const accessToken = tokenUtils.getAccessToken(tokenPayload);
  const refreshToken = tokenUtils.getRefreshToken(tokenPayload);
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      token: crypto.randomUUID() + crypto.randomUUID(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    }
  });
  return {
    accessToken,
    refreshToken,
    token: session.token,
    user
  };
};
var getUserSession = async (req) => {
  const token = req.cookies?.["better-auth.session_token"] || req.headers.authorization?.split(" ")[1];
  if (!token) {
    return null;
  }
  const session = await prisma.session.findFirst({
    where: {
      token,
      expiresAt: {
        gt: new Date
      }
    },
    include: {
      user: true
    }
  });
  return session;
};
var authService = {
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

// src/shared/utils/catchAsync.ts
var catchAsync = (fn) => {
  return async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (error) {
      next(error);
    }
  };
};

// src/shared/utils/sendResponse.ts
var sendResponse = (res, responseData) => {
  const { status, success, message, data, meta } = responseData;
  res.status(status).json({
    success,
    message,
    data,
    meta
  });
};

// src/modules/auth/auth.controller.ts
var registerUser2 = catchAsync(async (req, res) => {
  const payload = req.body;
  const result = await authService.registerUser(payload);
  const { accessToken, refreshToken, token, ...rest } = result;
  tokenUtils.setAuthCookies(res, { accessToken, refreshToken, sessionToken: token });
  sendResponse(res, {
    status: status5.CREATED,
    success: true,
    message: "User registered successfully",
    data: {
      token,
      accessToken,
      refreshToken,
      ...rest
    }
  });
});
var loginUser2 = catchAsync(async (req, res) => {
  const payload = req.body;
  const requestHeaders = new Headers;
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") {
      requestHeaders.set(key, value);
    } else if (Array.isArray(value)) {
      requestHeaders.set(key, value.join(", "));
    }
  }
  const result = await authService.loginUser(payload, requestHeaders);
  if (result?.needsVerification) {
    const n = result;
    return sendResponse(res, {
      status: status5.FORBIDDEN,
      success: false,
      message: "Email not verified",
      data: { email: n.email }
    });
  }
  const {
    accessToken,
    refreshToken,
    token,
    ...rest
  } = result;
  if (typeof token !== "string") {
    throw new AppError(status5.INTERNAL_SERVER_ERROR, "Session token is missing");
  }
  if (typeof accessToken !== "string" || typeof refreshToken !== "string") {
    throw new AppError(status5.INTERNAL_SERVER_ERROR, "Auth tokens are missing");
  }
  tokenUtils.setAuthCookies(res, {
    accessToken,
    refreshToken,
    sessionToken: token
  });
  return sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "User logged in successfully",
    data: {
      token,
      accessToken,
      refreshToken,
      ...rest
    }
  });
});
var getMe2 = catchAsync(async (req, res) => {
  const user = req.user;
  const result = await authService.getMe(user);
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "User profile fetched successfully",
    data: result
  });
});
var updateProfile2 = catchAsync(async (req, res) => {
  const { name, image } = req.body;
  const user = req.user;
  const result = await authService.updateProfile(user, { name, image });
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "Profile updated successfully",
    data: result
  });
});
var getNewToken2 = catchAsync(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  const betterAuthSessionToken = req.cookies["better-auth.session_token"];
  if (!refreshToken) {
    throw new AppError(status5.UNAUTHORIZED, "Refresh token is missing");
  }
  const result = await authService.getNewToken(refreshToken, betterAuthSessionToken);
  const { accessToken, refreshToken: newRefreshToken, sessionToken } = result;
  tokenUtils.setAuthCookies(res, { accessToken, refreshToken: newRefreshToken, sessionToken });
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "New tokens generated successfully",
    data: {
      accessToken,
      refreshToken: newRefreshToken,
      sessionToken
    }
  });
});
var changePassword2 = catchAsync(async (req, res) => {
  const payload = req.body;
  const betterAuthSessionToken = req.cookies["better-auth.session_token"];
  const result = await authService.changePassword(payload, betterAuthSessionToken);
  const { accessToken, refreshToken, token } = result;
  tokenUtils.setAuthCookies(res, { accessToken, refreshToken, sessionToken: token });
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "Password changed successfully",
    data: result
  });
});
var logoutUser2 = catchAsync(async (req, res) => {
  const betterAuthSessionToken = req.cookies["better-auth.session_token"];
  const result = await authService.logoutUser(betterAuthSessionToken);
  cookieUtils.clearCookie(res, "accessToken", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/"
  });
  cookieUtils.clearCookie(res, "refreshToken", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/"
  });
  cookieUtils.clearCookie(res, "better-auth.session_token", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/"
  });
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "User logged out successfully",
    data: result
  });
});
var verifyEmail2 = catchAsync(async (req, res) => {
  const { email, otp } = req.body;
  await authService.verifyEmail(email, otp);
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "Email verified successfully"
  });
});
var resendOTP2 = catchAsync(async (req, res) => {
  const { email } = req.body;
  await authService.resendOTP(email);
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "Verification OTP resent successfully"
  });
});
var forgetPassword2 = catchAsync(async (req, res) => {
  const { email } = req.body;
  await authService.forgetPassword(email);
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "Password reset OTP sent to email successfully"
  });
});
var resetPassword2 = catchAsync(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  await authService.resetPassword(email, otp, newPassword);
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "Password reset successfully"
  });
});
var googleLogin2 = catchAsync(async (req, res) => {
  const payload = req.body;
  const result = await authService.googleLogin(payload);
  const { accessToken, refreshToken, token, user } = result;
  if (token) {
    tokenUtils.setAuthCookies(res, {
      accessToken,
      refreshToken,
      sessionToken: token
    });
  } else {
    tokenUtils.setAccessTokenCookie(res, accessToken);
    tokenUtils.setRefreshTokenCookie(res, refreshToken);
  }
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "Google login successful",
    data: {
      accessToken,
      refreshToken,
      token,
      user
    }
  });
});
var getUserSession2 = catchAsync(async (req, res) => {
  const session = await authService.getUserSession(req);
  if (!session) {
    throw new AppError(status5.UNAUTHORIZED, "No active session found");
  }
  sendResponse(res, {
    status: status5.OK,
    success: true,
    message: "User Session retrieved successfully",
    data: session
  });
});
var authController = {
  registerUser: registerUser2,
  loginUser: loginUser2,
  getMe: getMe2,
  updateProfile: updateProfile2,
  getNewToken: getNewToken2,
  changePassword: changePassword2,
  logoutUser: logoutUser2,
  verifyEmail: verifyEmail2,
  resendOTP: resendOTP2,
  forgetPassword: forgetPassword2,
  googleLogin: googleLogin2,
  resetPassword: resetPassword2,
  getUserSession: getUserSession2
};

// src/shared/middlewares/checkAuth.ts
import status6 from "http-status";
init_prisma();
import { UserStatus as UserStatus3 } from "@prisma/client";
var checkAuth = (...authRoles) => async (req, res, next) => {
  try {
    const sessionToken = cookieUtils.getCookie(req, "better-auth.session_token");
    if (sessionToken) {
      const sessionExists = await prisma.session.findFirst({
        where: {
          token: sessionToken,
          expiresAt: {
            gt: new Date
          }
        },
        select: {
          expiresAt: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              image: true,
              status: true,
              isDeleted: true,
              deactivatedAt: true,
              emailVerified: true
            }
          }
        }
      });
      if (sessionExists && sessionExists.user) {
        const user = sessionExists.user;
        const now = new Date;
        const expiresAt = new Date(sessionExists.expiresAt);
        const createdAt = new Date(sessionExists.createdAt);
        const sessionLifeTime = expiresAt.getTime() - createdAt.getTime();
        const timeRemaining = expiresAt.getTime() - now.getTime();
        const percentRemaining = timeRemaining / sessionLifeTime * 100;
        if (percentRemaining < 20) {
          res.setHeader("X-Session-Refresh", "true");
          res.setHeader("X-Session-Expires-At", expiresAt.toISOString());
          res.setHeader("X-Time-Remaining", timeRemaining.toString());
        }
        if (user.status === UserStatus3.BLOCKED || user.status === UserStatus3.DELETED) {
          throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! User is not active.");
        }
        if (user.isDeleted) {
          throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! User is deleted.");
        }
        if (user.deactivatedAt) {
          throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! Account is deactivated. Log in again to reactivate it.");
        }
        if (!user.emailVerified) {
          throw new AppError(status6.FORBIDDEN, "Email not verified. Please verify your email first.");
        }
        if (authRoles.length > 0 && !authRoles.includes(user.role)) {
          throw new AppError(status6.FORBIDDEN, "Forbidden access! You do not have permission to access this resource.");
        }
        req.user = {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          image: user.image
        };
      }
    }
    const bearerToken = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice("Bearer ".length) : undefined;
    const accessToken = cookieUtils.getCookie(req, "accessToken") || bearerToken;
    if (!accessToken) {
      if (req.user?.id) {
        return next();
      }
      throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! No access token provided.");
    }
    const verifiedToken = jwtUtils.verifyToken(accessToken, envVars.ACCESS_TOKEN_SECRET);
    if (!verifiedToken.success) {
      const message = verifiedToken.code === "TOKEN_EXPIRED" ? "Unauthorized access! Access token has expired. Please refresh your token." : "Unauthorized access! Invalid access token.";
      throw new AppError(status6.UNAUTHORIZED, message);
    }
    if (!req.user) {
      const tokenData = verifiedToken.data;
      const userId = String(tokenData.userId || tokenData.id || "");
      if (!userId) {
        throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! User information is missing in the token.");
      }
      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          image: true,
          status: true,
          isDeleted: true,
          deactivatedAt: true,
          tokenVersion: true,
          emailVerified: true
        }
      });
      if (!dbUser || dbUser.isDeleted || dbUser.status === UserStatus3.DELETED) {
        throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! User is deleted.");
      }
      if (dbUser.status === UserStatus3.BLOCKED) {
        throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! User is not active.");
      }
      if (dbUser.deactivatedAt) {
        throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! Account is deactivated. Log in again to reactivate it.");
      }
      if (!dbUser.emailVerified) {
        throw new AppError(status6.FORBIDDEN, "Email not verified. Please verify your email first.");
      }
      if ((tokenData.tokenVersion ?? 0) !== dbUser.tokenVersion) {
        throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! Session has been revoked. Please log in again.");
      }
      if (authRoles.length > 0 && !authRoles.includes(dbUser.role)) {
        throw new AppError(status6.FORBIDDEN, "Forbidden access! You do not have permission to access this resource.");
      }
      req.user = {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        image: dbUser.image ?? ""
      };
    }
    if (!req.user?.id) {
      throw new AppError(status6.UNAUTHORIZED, "Unauthorized access! User information is missing in the token.");
    }
    next();
  } catch (error) {
    next(error);
  }
};

// src/config/rateLimit.ts
import rateLimit from "express-rate-limit";
var windowMs = parseInt(envVars.RATE_LIMIT_WINDOW_MS || "900000", 10);
var maxRequests = parseInt(envVars.RATE_LIMIT_MAX_REQUESTS || (envVars.NODE_ENV === "production" ? "100" : "1000"), 10);
var globalLimiter = rateLimit({
  windowMs,
  max: maxRequests,
  skip: (req) => req.path === "/api/v1/analytics/visit" || req.path === "/api/v1/translate" || req.method === "GET" && req.path === "/api/v1/notifications",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later."
  }
});
var authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: envVars.NODE_ENV === "production" ? 20 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts, please try again later."
  }
});
var paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: envVars.NODE_ENV === "production" ? 30 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many payment/order requests, please try again later."
  }
});
var uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: envVars.NODE_ENV === "production" ? 60 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many uploads, please try again later."
  }
});
var visitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: envVars.NODE_ENV === "production" ? 300 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later."
  }
});
var translateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: envVars.NODE_ENV === "production" ? 600 : 3000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many translation requests, please try again later."
  }
});

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/register", authLimiter, authController.registerUser);
router.post("/login", authLimiter, authController.loginUser);
router.get("/me", checkAuth(Role5.SUPER_ADMIN, Role5.CX_ADMIN, Role5.CUSTOMER), authController.getMe);
router.get("/session", checkAuth(Role5.SUPER_ADMIN, Role5.CX_ADMIN, Role5.CUSTOMER), authController.getUserSession);
router.post("/refresh-token", authLimiter, authController.getNewToken);
router.post("/change-password", checkAuth(Role5.SUPER_ADMIN, Role5.CX_ADMIN, Role5.CUSTOMER), authController.changePassword);
router.post("/logout", authController.logoutUser);
router.post("/verify-email", authLimiter, authController.verifyEmail);
router.post("/forget-password", authLimiter, authController.forgetPassword);
router.post("/reset-password", authLimiter, authController.resetPassword);
router.post("/resend-otp", authLimiter, authController.resendOTP);
router.post("/google-login", authLimiter, authController.googleLogin);
router.patch("/profile", checkAuth(Role5.SUPER_ADMIN, Role5.CX_ADMIN, Role5.CUSTOMER), authController.updateProfile);
var authRoutes = router;

// src/modules/product/product.route.ts
import { Router as Router2 } from "express";

// src/modules/product/product.controller.ts
import { status as status8 } from "http-status";

// src/modules/product/product.service.ts
init_prisma();
import status7 from "http-status";
import { ProductStatus as ProductStatus2, Role as Role6, SellerStatus as SellerStatus2 } from "@prisma/client";

// src/shared/utils/pagination.ts
function getPagination(query, defaultLimit = 10) {
  const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(query.limit || defaultLimit), 10) || defaultLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip, take: limit };
}
function buildPaginationMeta(total, page, limit) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  };
}

// src/config/cache.ts
var memoryStore = new Map;
var MAX_MEMORY_ENTRIES = 1000;
var memoryGet = (key) => {
  const entry = memoryStore.get(key);
  if (!entry)
    return null;
  if (entry.expiresAt < Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value;
};
var memorySet = (key, value, ttlSeconds) => {
  if (memoryStore.size >= MAX_MEMORY_ENTRIES) {
    const oldest = memoryStore.keys().next().value;
    if (oldest)
      memoryStore.delete(oldest);
  }
  memoryStore.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
};
var redisClient = null;
var redisInitFailed = false;
var getRedis = async () => {
  if (!envVars.REDIS_URL || redisInitFailed)
    return null;
  if (redisClient)
    return redisClient;
  try {
    const { default: Redis } = await import("ioredis");
    const client = new Redis(envVars.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000
    });
    client.on("error", (err) => {
      logger.error("Redis cache error, in-memory fallback use hobe:", err.message);
    });
    redisClient = client;
    return redisClient;
  } catch (error) {
    redisInitFailed = true;
    logger.error("Redis cache init fail, in-memory fallback:", error);
    return null;
  }
};
var cacheGet = async (key) => {
  try {
    const redis = await getRedis();
    const raw = redis ? await redis.get(key) : memoryGet(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    const raw = memoryGet(key);
    return raw ? JSON.parse(raw) : null;
  }
};
var cacheSet = async (key, value, ttlSeconds = envVars.CACHE_TTL_SECONDS) => {
  const raw = JSON.stringify(value);
  memorySet(key, raw, ttlSeconds);
  try {
    const redis = await getRedis();
    if (redis)
      await redis.set(key, raw, "EX", ttlSeconds);
  } catch {}
};
var cacheDel = async (key) => {
  memoryStore.delete(key);
  try {
    const redis = await getRedis();
    if (redis)
      await redis.del(key);
  } catch {}
};
var versionKey = (namespace) => `cache-version:${namespace}`;
var versionMirror = new Map;
var getCacheVersion = async (namespace) => {
  const mirror = versionMirror.get(namespace);
  if (mirror && Date.now() - mirror.at < 5000)
    return mirror.version;
  const version = await cacheGet(versionKey(namespace)) ?? 1;
  versionMirror.set(namespace, { version, at: Date.now() });
  return version;
};
var bumpCacheVersion = async (namespace) => {
  try {
    const redis = await getRedis();
    if (redis) {
      let next = await redis.incr(versionKey(namespace));
      if (next < 2)
        next = await redis.incr(versionKey(namespace));
      memorySet(versionKey(namespace), JSON.stringify(next), 86400);
      versionMirror.set(namespace, { version: next, at: Date.now() });
      return;
    }
  } catch {}
  const current = await getCacheVersion(namespace);
  await cacheSet(versionKey(namespace), current + 1, 86400);
  versionMirror.set(namespace, { version: current + 1, at: Date.now() });
};

// src/modules/product/product.service.ts
var PRODUCT_CACHE_NAMESPACE = "products";
var isAdmin = (role) => role === Role6.SUPER_ADMIN || role === Role6.CX_ADMIN;
var normalizeImages = (images) => {
  if (Array.isArray(images))
    return JSON.stringify(images);
  if (typeof images === "string")
    return images;
  return;
};
var createProduct = async (sellerId, payload) => {
  const seller = await prisma.user.findUnique({
    where: { id: sellerId },
    select: {
      role: true,
      sellerProfile: { select: { status: true } }
    }
  });
  if (!isAdmin(seller?.role) && seller?.sellerProfile?.status !== SellerStatus2.ACTIVE) {
    throw new AppError(status7.FORBIDDEN, "Create a free seller account before posting a product.");
  }
  const category = await prisma.category.findFirst({
    where: { id: payload.categoryId, isActive: true },
    select: { id: true }
  });
  if (!category) {
    throw new AppError(status7.BAD_REQUEST, "Category not found");
  }
  const data = await prisma.product.create({
    data: {
      productTitle: payload.productTitle,
      description: payload.description,
      categoryId: payload.categoryId,
      thumbnail: payload.thumbnail,
      images: normalizeImages(payload.images) ?? "",
      price: payload.price,
      currency: payload.currency,
      location: payload.location,
      tags: payload.tags ?? [],
      productCondition: payload.productCondition,
      listingType: payload.listingType,
      deliveryDays: payload.deliveryDays,
      quantity: payload.quantity ?? 1,
      status: payload.status === ProductStatus2.UNAVAILABLE ? ProductStatus2.UNAVAILABLE : (payload.quantity ?? 1) <= 0 ? ProductStatus2.OUT_OF_STOCK : ProductStatus2.ACTIVE,
      sellerId
    }
  });
  await Promise.all([
    notifyUsers([
      {
        userId: sellerId,
        type: "PRODUCT_POSTED",
        title: "Product posted",
        message: `${data.productTitle} is now listed on Opperd.`,
        link: `/products/${data.id}`,
        dedupeKey: `product:${data.id}:posted:seller`
      }
    ]),
    notifyAdmins({
      type: "PRODUCT_POSTED",
      title: "New product posted",
      message: `${data.productTitle} was just listed by a seller.`,
      link: "/manage-products",
      dedupeKey: `product:${data.id}:posted`
    }),
    bumpCacheVersion(PRODUCT_CACHE_NAMESPACE)
  ]);
  return data;
};
var getAllProducts = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query, 20);
  const where = { isDeleted: false };
  if (typeof query.sellerId === "string" && query.sellerId) {
    where.sellerId = query.sellerId;
  }
  if (typeof query.categoryId === "string" && query.categoryId) {
    where.categoryId = query.categoryId;
  }
  if (typeof query.status === "string" && Object.values(ProductStatus2).includes(query.status)) {
    where.status = query.status;
  } else if (!where.sellerId) {
    where.status = {
      in: [ProductStatus2.ACTIVE, ProductStatus2.OUT_OF_STOCK]
    };
  }
  if (typeof query.listingType === "string" && query.listingType) {
    where.listingType = query.listingType;
  }
  if (typeof query.productCondition === "string" && query.productCondition) {
    where.productCondition = query.productCondition;
  }
  if (query.isFeatured === "true" || query.isFeatured === true) {
    where.isFeatured = true;
  }
  const minPrice = Number(query.minPrice);
  const maxPrice = Number(query.maxPrice);
  if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
    where.price = {
      ...Number.isFinite(minPrice) ? { gte: minPrice } : {},
      ...Number.isFinite(maxPrice) ? { lte: maxPrice } : {}
    };
  }
  if (typeof query.searchTerm === "string" && query.searchTerm.trim()) {
    const term = query.searchTerm.trim();
    where.OR = [
      { productTitle: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } }
    ];
  }
  const location = typeof query.location === "string" ? query.location.trim().slice(0, 80) : "";
  const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
  const cacheKey = `products:v${version}:${JSON.stringify({ where, page, limit, location: location.toLowerCase() })}`;
  const cached = await cacheGet(cacheKey);
  if (cached)
    return cached;
  const include = {
    seller: { select: { id: true, name: true, image: true } },
    category: { select: { id: true, name: true } }
  };
  let data;
  let total;
  if (location) {
    const matchWhere = {
      OR: [
        { location: { contains: location, mode: "insensitive" } },
        { seller: { city: { contains: location, mode: "insensitive" } } },
        {
          seller: {
            sellerProfile: {
              city: { contains: location, mode: "insensitive" }
            }
          }
        }
      ]
    };
    const nearWhere = { AND: [where, matchWhere] };
    const notContains = {
      mode: "insensitive",
      not: { contains: location }
    };
    const farWhere = {
      AND: [
        where,
        { location: notContains },
        {
          OR: [
            { seller: { city: null } },
            { seller: { city: notContains } }
          ]
        },
        {
          OR: [
            { seller: { sellerProfile: null } },
            { seller: { sellerProfile: { city: null } } },
            { seller: { sellerProfile: { city: notContains } } }
          ]
        }
      ]
    };
    const [nearTotal, totalCount] = await Promise.all([
      prisma.product.count({ where: nearWhere }),
      prisma.product.count({ where })
    ]);
    total = totalCount;
    const nearSkip = Math.min(skip, nearTotal);
    const nearTake = Math.max(0, Math.min(take, nearTotal - skip));
    const farSkip = Math.max(0, skip - nearTotal);
    const farTake = take - nearTake;
    const [near, far] = await Promise.all([
      nearTake > 0 ? prisma.product.findMany({
        where: nearWhere,
        include,
        orderBy: { createdAt: "desc" },
        skip: nearSkip,
        take: nearTake
      }) : Promise.resolve([]),
      farTake > 0 ? prisma.product.findMany({
        where: farWhere,
        include,
        orderBy: { createdAt: "desc" },
        skip: farSkip,
        take: farTake
      }) : Promise.resolve([])
    ]);
    data = [...near, ...far];
  } else {
    [data, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include,
        orderBy: { createdAt: "desc" },
        skip,
        take
      }),
      prisma.product.count({ where })
    ]);
  }
  const trimmed = data.map((product) => ({
    ...product,
    description: product.description.length > 280 ? `${product.description.slice(0, 280)}…` : product.description
  }));
  const result = { data: trimmed, meta: buildPaginationMeta(total, page, limit) };
  await cacheSet(cacheKey, result);
  return result;
};
var searchProducts = async (query) => {
  const { page, limit, skip, take } = getPagination(query, 10);
  const searchTerm = typeof query.searchTerm === "string" ? query.searchTerm.trim() : "";
  const where = {
    isDeleted: false,
    status: { in: [ProductStatus2.ACTIVE, ProductStatus2.OUT_OF_STOCK] },
    ...searchTerm ? {
      OR: [
        {
          productTitle: {
            contains: searchTerm,
            mode: "insensitive"
          }
        },
        {
          description: {
            contains: searchTerm,
            mode: "insensitive"
          }
        }
      ]
    } : {}
  };
  const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
  const cacheKey = `products-search:v${version}:${JSON.stringify({ searchTerm, page, limit })}`;
  const cachedSearch = await cacheGet(cacheKey);
  if (cachedSearch)
    return cachedSearch;
  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        productTitle: true,
        thumbnail: true,
        images: true,
        price: true,
        currency: true,
        status: true,
        quantity: true
      },
      take,
      skip,
      orderBy: { createdAt: "desc" }
    }),
    prisma.product.count({ where })
  ]);
  const result = { data, meta: buildPaginationMeta(total, page, limit) };
  await cacheSet(cacheKey, result, 30);
  return result;
};
var getProductById = async (id) => {
  if (!id) {
    throw new AppError(status7.BAD_REQUEST, "Product ID is required");
  }
  const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
  const cacheKey = `product:v${version}:${id}`;
  const cached = await cacheGet(cacheKey);
  if (cached)
    return cached;
  const data = await prisma.product.findFirst({
    where: { id, isDeleted: false },
    include: {
      seller: { select: { id: true, name: true, email: true, image: true } },
      category: { select: { id: true, name: true } }
    }
  });
  if (!data) {
    throw new AppError(status7.NOT_FOUND, "Product not found");
  }
  await cacheSet(cacheKey, data, 30);
  return data;
};
var assertCanModifyProduct = async (id, user) => {
  const product = await prisma.product.findFirst({
    where: { id, isDeleted: false },
    select: { id: true, sellerId: true, status: true, quantity: true }
  });
  if (!product) {
    throw new AppError(status7.NOT_FOUND, "Product not found");
  }
  if (product.sellerId !== user.id && !isAdmin(user.role)) {
    throw new AppError(status7.FORBIDDEN, "You can only modify your own products");
  }
  return product;
};
var updateProduct = async (id, user, payload) => {
  const existing = await assertCanModifyProduct(id, user);
  const data = {};
  if (payload.productTitle !== undefined)
    data.productTitle = payload.productTitle;
  if (payload.description !== undefined)
    data.description = payload.description;
  if (payload.categoryId !== undefined) {
    data.category = { connect: { id: payload.categoryId } };
  }
  if (payload.thumbnail !== undefined)
    data.thumbnail = payload.thumbnail;
  if (payload.images !== undefined) {
    data.images = normalizeImages(payload.images);
  }
  if (payload.price !== undefined)
    data.price = payload.price;
  if (payload.currency !== undefined)
    data.currency = payload.currency;
  if (payload.location !== undefined)
    data.location = payload.location;
  if (payload.tags !== undefined)
    data.tags = payload.tags;
  if (payload.productCondition !== undefined) {
    data.productCondition = payload.productCondition;
  }
  if (payload.listingType !== undefined)
    data.listingType = payload.listingType;
  if (payload.deliveryDays !== undefined)
    data.deliveryDays = payload.deliveryDays;
  let nextQuantity = payload.quantity !== undefined ? Math.max(0, Math.floor(payload.quantity)) : existing.quantity;
  let nextStatus = payload.status ?? existing.status;
  if (payload.status !== undefined) {
    if ((payload.status === ProductStatus2.BANNED || existing.status === ProductStatus2.BANNED) && user.role !== Role6.SUPER_ADMIN) {
      throw new AppError(status7.FORBIDDEN, "Only Super Admin can ban or unban a product");
    }
    if (payload.status === ProductStatus2.OUT_OF_STOCK && payload.quantity === undefined) {
      nextQuantity = 0;
    }
    if (payload.status === ProductStatus2.ACTIVE && nextQuantity <= 0) {
      nextQuantity = 1;
    }
  }
  if (payload.quantity !== undefined) {
    if (nextQuantity <= 0 && nextStatus !== ProductStatus2.UNAVAILABLE && nextStatus !== ProductStatus2.BANNED) {
      nextStatus = ProductStatus2.OUT_OF_STOCK;
    } else if (nextQuantity > 0 && nextStatus === ProductStatus2.OUT_OF_STOCK) {
      nextStatus = ProductStatus2.ACTIVE;
    }
  }
  if (payload.quantity !== undefined || payload.status !== undefined) {
    data.quantity = nextQuantity;
    data.status = nextStatus;
  }
  if (payload.isFeatured !== undefined && isAdmin(user.role)) {
    data.isFeatured = payload.isFeatured;
  }
  const updated = await prisma.product.update({ where: { id }, data });
  await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
  return updated;
};
var deleteProduct = async (id, user) => {
  const product = await assertCanModifyProduct(id, user);
  if (product.sellerId !== user.id && user.role !== Role6.SUPER_ADMIN) {
    throw new AppError(status7.FORBIDDEN, "Only Super Admin can delete another user's product");
  }
  const data = await prisma.product.update({
    where: { id },
    data: { isDeleted: true, deletedAt: new Date }
  });
  await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
  return data;
};
var toggleLike = async (userId, productId) => {
  const product = await prisma.product.findFirst({
    where: { id: productId, isDeleted: false },
    select: { id: true }
  });
  if (!product)
    throw new AppError(status7.NOT_FOUND, "Product not found");
  const existing = await prisma.productLike.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { id: true }
  });
  const [, updated] = await prisma.$transaction([
    existing ? prisma.productLike.delete({ where: { id: existing.id } }) : prisma.productLike.create({ data: { userId, productId } }),
    prisma.product.update({
      where: { id: productId },
      data: { likeCount: existing ? { decrement: 1 } : { increment: 1 } },
      select: { likeCount: true }
    })
  ]);
  const likeCount = Math.max(0, updated.likeCount);
  if (updated.likeCount < 0) {
    await prisma.product.update({ where: { id: productId }, data: { likeCount: 0 } });
  }
  return { liked: !existing, likeCount };
};
var getMyLikes = async (userId) => {
  const rows = await prisma.productLike.findMany({
    where: { userId },
    select: { productId: true },
    orderBy: { createdAt: "desc" },
    take: 500
  });
  return rows.map((row) => row.productId);
};
var recordView = async (productId) => {
  const updated = await prisma.product.updateMany({
    where: { id: productId, isDeleted: false },
    data: { viewCount: { increment: 1 } }
  });
  if (updated.count === 0)
    throw new AppError(status7.NOT_FOUND, "Product not found");
  return { ok: true };
};
var getRecommended = async (query = {}) => {
  const limit = Math.min(24, Math.max(1, Number(query.limit) || 12));
  const location = typeof query.location === "string" ? query.location.trim().slice(0, 80) : "";
  const categoryId = typeof query.categoryId === "string" ? query.categoryId : "";
  const excludeId = typeof query.excludeId === "string" ? query.excludeId : "";
  const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
  const cacheKey = `products-recommended:v${version}:${JSON.stringify({ limit, location: location.toLowerCase(), categoryId, excludeId })}`;
  const cached = await cacheGet(cacheKey);
  if (cached)
    return cached;
  const rows = await prisma.$queryRaw`
        SELECT p."id",
            (
                COALESCE(sales.cnt, 0) * 50
                + p."likeCount" * 10
                + p."ratingAvg" * LN(1 + p."ratingCount") * 8
                + LN(1 + p."viewCount") * 5
                + 20 * EXP(-EXTRACT(EPOCH FROM (NOW() - p."createdAt")) / 86400 / 14)
                + CASE WHEN ${location} <> '' AND p."location" ILIKE '%' || ${location} || '%' THEN 25 ELSE 0 END
                + CASE WHEN ${categoryId} <> '' AND p."categoryId" = ${categoryId} THEN 30 ELSE 0 END
            )::float AS score
        FROM "product" p
        LEFT JOIN (
            SELECT oi."productId", COUNT(*)::int AS cnt
            FROM "order_item" oi
            JOIN "order" o ON o."id" = oi."orderId"
            WHERE o."status" IN ('PAID', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED')
            GROUP BY oi."productId"
        ) sales ON sales."productId" = p."id"
        WHERE p."isDeleted" = false
          AND p."status" = 'ACTIVE'
          AND (${excludeId} = '' OR p."id" <> ${excludeId})
        ORDER BY score DESC, p."createdAt" DESC
        LIMIT ${limit}
    `;
  if (rows.length === 0)
    return [];
  const products = await prisma.product.findMany({
    where: { id: { in: rows.map((row) => row.id) } },
    include: {
      seller: { select: { id: true, name: true, image: true } },
      category: { select: { id: true, name: true } }
    }
  });
  const byId = new Map(products.map((product) => [product.id, product]));
  const data = rows.map((row) => byId.get(row.id)).filter(Boolean).map((product) => ({
    ...product,
    description: product.description.length > 280 ? `${product.description.slice(0, 280)}…` : product.description
  }));
  await cacheSet(cacheKey, data, 60);
  return data;
};
var recomputeRating = async (productId) => {
  const agg = await prisma.productReview.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: { rating: true }
  });
  const ratingAvg = agg._avg.rating ?? 0;
  const ratingCount = agg._count.rating;
  await prisma.product.update({
    where: { id: productId },
    data: { ratingAvg, ratingCount }
  });
  return { ratingAvg, ratingCount };
};
var getReviews = async (productId) => {
  const reviews = await prisma.productReview.findMany({
    where: { productId },
    include: { user: { select: { id: true, name: true, image: true } } },
    orderBy: { createdAt: "desc" },
    take: 100
  });
  return reviews;
};
var upsertReview = async (userId, productId, payload) => {
  const rating = Number(payload.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError(status7.BAD_REQUEST, "Rating must be between 1 and 5");
  }
  const text = typeof payload.text === "string" ? payload.text.trim().slice(0, 1000) : "";
  const product = await prisma.product.findFirst({
    where: { id: productId, isDeleted: false },
    select: { id: true, sellerId: true, productTitle: true }
  });
  if (!product)
    throw new AppError(status7.NOT_FOUND, "Product not found");
  if (product.sellerId === userId) {
    throw new AppError(status7.FORBIDDEN, "You cannot review your own product");
  }
  const existing = await prisma.productReview.findUnique({
    where: { userId_productId: { userId, productId } },
    select: { id: true }
  });
  const review = await prisma.productReview.upsert({
    where: { userId_productId: { userId, productId } },
    create: { userId, productId, rating, text: text || null },
    update: { rating, text: text || null },
    include: { user: { select: { id: true, name: true, image: true } } }
  });
  const summary = await recomputeRating(productId);
  if (!existing) {
    await notifyUsers([
      {
        userId: product.sellerId,
        type: "PRODUCT_REVIEW",
        title: "New review on your product",
        message: `${product.productTitle} got a ${rating}-star review.`,
        link: `/products/${productId}`,
        dedupeKey: `review:${review.id}`
      }
    ]).catch(() => {
      return;
    });
  }
  return { review, ...summary };
};
var deleteReview = async (user, productId, reviewId) => {
  const review = await prisma.productReview.findFirst({
    where: { id: reviewId, productId },
    select: { id: true, userId: true }
  });
  if (!review)
    throw new AppError(status7.NOT_FOUND, "Review not found");
  if (review.userId !== user.id && !isAdmin(user.role)) {
    throw new AppError(status7.FORBIDDEN, "You can only delete your own review");
  }
  await prisma.productReview.delete({ where: { id: reviewId } });
  const summary = await recomputeRating(productId);
  return { deleted: true, ...summary };
};
var commentInclude = {
  user: { select: { id: true, name: true, image: true } }
};
var getComments = async (productId) => {
  return prisma.productComment.findMany({
    where: { productId, parentId: null },
    include: {
      ...commentInclude,
      replies: {
        include: commentInclude,
        orderBy: { createdAt: "asc" }
      }
    },
    orderBy: { createdAt: "desc" },
    take: 100
  });
};
var createComment = async (userId, productId, payload) => {
  const text = typeof payload.text === "string" ? payload.text.trim().slice(0, 1000) : "";
  if (!text)
    throw new AppError(status7.BAD_REQUEST, "Comment cannot be empty");
  const product = await prisma.product.findFirst({
    where: { id: productId, isDeleted: false },
    select: { id: true, sellerId: true, productTitle: true }
  });
  if (!product)
    throw new AppError(status7.NOT_FOUND, "Product not found");
  let parentId = null;
  let parentAuthorId = null;
  if (typeof payload.parentId === "string" && payload.parentId) {
    const parent = await prisma.productComment.findFirst({
      where: { id: payload.parentId, productId },
      select: { id: true, parentId: true, userId: true }
    });
    if (!parent)
      throw new AppError(status7.BAD_REQUEST, "Parent comment not found");
    parentId = parent.parentId ?? parent.id;
    parentAuthorId = parent.userId;
  }
  const comment = await prisma.productComment.create({
    data: { userId, productId, parentId, text },
    include: commentInclude
  });
  const notifyTargets = new Set;
  if (product.sellerId !== userId)
    notifyTargets.add(product.sellerId);
  if (parentAuthorId && parentAuthorId !== userId)
    notifyTargets.add(parentAuthorId);
  if (notifyTargets.size > 0) {
    await notifyUsers([...notifyTargets].map((targetId) => ({
      userId: targetId,
      type: parentId ? "COMMENT_REPLY" : "PRODUCT_COMMENT",
      title: parentId ? "Reply to your comment" : "New comment on your product",
      message: `${product.productTitle}: ${text.slice(0, 80)}`,
      link: `/products/${productId}`,
      dedupeKey: `comment:${comment.id}:${targetId}`
    }))).catch(() => {
      return;
    });
  }
  return comment;
};
var deleteComment = async (user, productId, commentId) => {
  const comment = await prisma.productComment.findFirst({
    where: { id: commentId, productId },
    select: { id: true, userId: true }
  });
  if (!comment)
    throw new AppError(status7.NOT_FOUND, "Comment not found");
  if (comment.userId !== user.id && !isAdmin(user.role)) {
    throw new AppError(status7.FORBIDDEN, "You can only delete your own comment");
  }
  await prisma.productComment.delete({ where: { id: commentId } });
  return { deleted: true };
};
var productService = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProducts,
  toggleLike,
  getMyLikes,
  recordView,
  getRecommended,
  getReviews,
  upsertReview,
  deleteReview,
  getComments,
  createComment,
  deleteComment
};

// src/modules/product/product.controller.ts
var createProduct2 = catchAsync(async (req, res) => {
  const sellerId = req.user.id;
  const payload = req.body;
  const data = await productService.createProduct(sellerId, payload);
  sendResponse(res, {
    status: status8.CREATED,
    success: true,
    message: `Product created successfully under category`,
    data
  });
});
var getAllProducts2 = catchAsync(async (req, res) => {
  const { data, meta } = await productService.getAllProducts(req.query);
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=30");
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Products fetched successfully",
    data,
    meta
  });
});
var searchProducts2 = catchAsync(async (req, res) => {
  const { data, meta } = await productService.searchProducts(req.query);
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=30");
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Search results fetched successfully",
    data,
    meta
  });
});
var getProductById2 = catchAsync(async (req, res) => {
  const { id } = req.params;
  const data = await productService.getProductById(id);
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Product fetched successfully",
    data
  });
});
var updateProduct2 = catchAsync(async (req, res) => {
  const { id } = req.params;
  const payload = req.body;
  const data = await productService.updateProduct(id, req.user, payload);
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Product updated successfully",
    data
  });
});
var deleteProduct2 = catchAsync(async (req, res) => {
  const { id } = req.params;
  const data = await productService.deleteProduct(id, req.user);
  sendResponse(res, {
    status: status8.OK,
    success: true,
    message: "Product deleted successfully",
    data
  });
});
var toggleLike2 = catchAsync(async (req, res) => {
  const data = await productService.toggleLike(req.user.id, req.params.id);
  sendResponse(res, { status: status8.OK, success: true, message: data.liked ? "Liked" : "Unliked", data });
});
var getMyLikes2 = catchAsync(async (req, res) => {
  const data = await productService.getMyLikes(req.user.id);
  sendResponse(res, { status: status8.OK, success: true, message: "My likes fetched", data });
});
var recordView2 = catchAsync(async (req, res) => {
  const data = await productService.recordView(req.params.id);
  sendResponse(res, { status: status8.OK, success: true, message: "View recorded", data });
});
var getRecommended2 = catchAsync(async (req, res) => {
  const data = await productService.getRecommended(req.query);
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=30");
  sendResponse(res, { status: status8.OK, success: true, message: "Recommended products fetched", data });
});
var getReviews2 = catchAsync(async (req, res) => {
  const data = await productService.getReviews(req.params.id);
  sendResponse(res, { status: status8.OK, success: true, message: "Reviews fetched", data });
});
var upsertReview2 = catchAsync(async (req, res) => {
  const data = await productService.upsertReview(req.user.id, req.params.id, req.body);
  sendResponse(res, { status: status8.OK, success: true, message: "Review saved", data });
});
var deleteReview2 = catchAsync(async (req, res) => {
  const data = await productService.deleteReview(req.user, req.params.id, req.params.reviewId);
  sendResponse(res, { status: status8.OK, success: true, message: "Review deleted", data });
});
var getComments2 = catchAsync(async (req, res) => {
  const data = await productService.getComments(req.params.id);
  sendResponse(res, { status: status8.OK, success: true, message: "Comments fetched", data });
});
var createComment2 = catchAsync(async (req, res) => {
  const data = await productService.createComment(req.user.id, req.params.id, req.body);
  sendResponse(res, { status: status8.CREATED, success: true, message: "Comment posted", data });
});
var deleteComment2 = catchAsync(async (req, res) => {
  const data = await productService.deleteComment(req.user, req.params.id, req.params.commentId);
  sendResponse(res, { status: status8.OK, success: true, message: "Comment deleted", data });
});
var productController = {
  createProduct: createProduct2,
  getAllProducts: getAllProducts2,
  getProductById: getProductById2,
  updateProduct: updateProduct2,
  deleteProduct: deleteProduct2,
  searchProducts: searchProducts2,
  toggleLike: toggleLike2,
  getMyLikes: getMyLikes2,
  recordView: recordView2,
  getRecommended: getRecommended2,
  getReviews: getReviews2,
  upsertReview: upsertReview2,
  deleteReview: deleteReview2,
  getComments: getComments2,
  createComment: createComment2,
  deleteComment: deleteComment2
};

// src/modules/product/product.route.ts
import { Role as Role7 } from "@prisma/client";

// src/shared/middlewares/validateRequest.ts
var validateRequest = (schema) => {
  return async (req, res, next) => {
    try {
      await schema.parseAsync({ body: req.body, params: req.params, query: req.query });
      next();
    } catch (error) {
      next(error);
    }
  };
};

// src/zod/product.validation.ts
import { z } from "zod";
import { Currency, ListingType, ProductCondition, ProductStatus as ProductStatus3 } from "@prisma/client";
var createProductSchema = z.object({
  body: z.object({
    productTitle: z.string().min(3, "Title must be at least 3 characters").max(255),
    description: z.string().min(10, "Description must be at least 10 characters"),
    categoryId: z.string().min(1, "Category is required"),
    thumbnail: z.string().url().optional(),
    images: z.union([
      z.string().min(1, "Image is required"),
      z.array(z.string().url()).min(1, "Image is required")
    ]),
    price: z.number().positive("Price must be a positive number"),
    location: z.string().min(1, "Location is required"),
    tags: z.array(z.string().min(1, "Tag cannot be empty")).optional(),
    currency: z.nativeEnum(Currency).optional(),
    productCondition: z.nativeEnum(ProductCondition).optional(),
    listingType: z.nativeEnum(ListingType).optional(),
    deliveryDays: z.number().int().positive("Delivery days must be a positive number"),
    quantity: z.number().int().min(0).max(1e5).optional(),
    status: z.nativeEnum(ProductStatus3).optional(),
    isFeatured: z.boolean().optional()
  })
});
var updateProductSchema = z.object({
  body: z.object({
    productTitle: z.string().min(3).max(255).optional(),
    description: z.string().min(10).optional(),
    categoryId: z.string().optional(),
    thumbnail: z.string().url().optional(),
    images: z.union([z.string().min(1), z.array(z.string().url())]).optional(),
    price: z.number().positive().optional(),
    location: z.string().optional(),
    tags: z.array(z.string().min(1)).optional(),
    currency: z.nativeEnum(Currency).optional(),
    productCondition: z.nativeEnum(ProductCondition).optional(),
    listingType: z.nativeEnum(ListingType).optional(),
    deliveryDays: z.number().int().positive().optional(),
    quantity: z.number().int().min(0).max(1e5).optional(),
    revisions: z.number().int().positive().optional(),
    status: z.nativeEnum(ProductStatus3).optional(),
    isFeatured: z.boolean().optional(),
    expiresAt: z.string().datetime().optional()
  })
});
var productValidation = {
  createProductSchema,
  updateProductSchema
};

// src/modules/product/product.route.ts
var router2 = Router2();
router2.get("/", productController.getAllProducts);
router2.get("/search", productController.searchProducts);
router2.get("/recommended", productController.getRecommended);
router2.get("/likes/mine", checkAuth(Role7.SUPER_ADMIN, Role7.CX_ADMIN, Role7.CUSTOMER), productController.getMyLikes);
router2.get("/:id", productController.getProductById);
router2.post("/:id/like", checkAuth(Role7.SUPER_ADMIN, Role7.CX_ADMIN, Role7.CUSTOMER), productController.toggleLike);
router2.post("/:id/view", productController.recordView);
router2.get("/:id/reviews", productController.getReviews);
router2.post("/:id/reviews", checkAuth(Role7.SUPER_ADMIN, Role7.CX_ADMIN, Role7.CUSTOMER), productController.upsertReview);
router2.delete("/:id/reviews/:reviewId", checkAuth(Role7.SUPER_ADMIN, Role7.CX_ADMIN, Role7.CUSTOMER), productController.deleteReview);
router2.get("/:id/comments", productController.getComments);
router2.post("/:id/comments", checkAuth(Role7.SUPER_ADMIN, Role7.CX_ADMIN, Role7.CUSTOMER), productController.createComment);
router2.delete("/:id/comments/:commentId", checkAuth(Role7.SUPER_ADMIN, Role7.CX_ADMIN, Role7.CUSTOMER), productController.deleteComment);
router2.post("/", checkAuth(Role7.SUPER_ADMIN, Role7.CX_ADMIN, Role7.CUSTOMER), validateRequest(productValidation.createProductSchema), productController.createProduct);
router2.patch("/:id", checkAuth(Role7.SUPER_ADMIN, Role7.CX_ADMIN, Role7.CUSTOMER), validateRequest(productValidation.updateProductSchema), productController.updateProduct);
router2.delete("/:id", checkAuth(Role7.SUPER_ADMIN, Role7.CX_ADMIN, Role7.CUSTOMER), productController.deleteProduct);
var productRoutes = router2;

// src/modules/category/category.route.ts
import { Router as Router3 } from "express";

// src/modules/category/category.controller.ts
import { status as status9 } from "http-status";

// src/modules/category/category.service.ts
init_prisma();
var CATEGORY_CACHE_NAMESPACE = "categories";
var createCategory = async (payload) => {
  const { name, slug, image, parentId } = payload;
  const data = await prisma.category.create({
    data: { name, slug, image, parentId: parentId ?? null }
  });
  await bumpCacheVersion(CATEGORY_CACHE_NAMESPACE);
  return data;
};
var getAllCategories = async () => {
  const version = await getCacheVersion(CATEGORY_CACHE_NAMESPACE);
  const cacheKey = `categories:v${version}:tree`;
  const cached = await cacheGet(cacheKey);
  if (cached)
    return cached;
  const data = await prisma.category.findMany({
    where: { parentId: null, isActive: true },
    include: {
      children: {
        where: { isActive: true },
        include: {
          children: { where: { isActive: true } }
        }
      }
    },
    orderBy: { name: "asc" }
  });
  await cacheSet(cacheKey, data);
  return data;
};
var getCategoryById = async (id) => {
  const data = await prisma.category.findUnique({
    where: { id },
    include: {
      parent: { select: { id: true, name: true, slug: true } },
      children: { where: { isActive: true } }
    }
  });
  return data;
};
var getCategoryBySlug = async (slug) => {
  const data = await prisma.category.findFirst({
    where: { slug },
    include: {
      parent: { select: { id: true, name: true, slug: true } },
      children: { where: { isActive: true } }
    }
  });
  return data;
};
var updateCategory = async (id, payload) => {
  const { name, slug, image, parentId, isActive } = payload;
  const data = await prisma.category.update({
    where: { id },
    data: { name, slug, image, parentId, isActive }
  });
  await bumpCacheVersion(CATEGORY_CACHE_NAMESPACE);
  return data;
};
var deleteCategory = async (id) => {
  const data = await prisma.category.update({
    where: { id },
    data: { isActive: false }
  });
  await bumpCacheVersion(CATEGORY_CACHE_NAMESPACE);
  return data;
};
var categoryService = {
  createCategory,
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  updateCategory,
  deleteCategory
};

// src/modules/category/category.controller.ts
var createCategory2 = catchAsync(async (req, res) => {
  const payload = req.body;
  const data = await categoryService.createCategory(payload);
  sendResponse(res, {
    status: status9.CREATED,
    success: true,
    message: "Category created successfully",
    data
  });
});
var getAllCategories2 = catchAsync(async (req, res) => {
  const data = await categoryService.getAllCategories();
  res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=60");
  sendResponse(res, {
    status: status9.OK,
    success: true,
    message: "Categories fetched successfully",
    data
  });
});
var getCategoryById2 = catchAsync(async (req, res) => {
  const id = req.params.id;
  const data = await categoryService.getCategoryById(id);
  sendResponse(res, {
    status: status9.OK,
    success: true,
    message: "Category fetched successfully",
    data
  });
});
var getCategoryBySlug2 = catchAsync(async (req, res) => {
  const { slug } = req.params;
  const data = await categoryService.getCategoryBySlug(slug);
  sendResponse(res, {
    status: status9.OK,
    success: true,
    message: "Category fetched successfully",
    data
  });
});
var updateCategory2 = catchAsync(async (req, res) => {
  const id = req.params.id;
  const payload = req.body;
  const data = await categoryService.updateCategory(id, payload);
  sendResponse(res, {
    status: status9.OK,
    success: true,
    message: "Category updated successfully",
    data
  });
});
var deleteCategory2 = catchAsync(async (req, res) => {
  const id = req.params.id;
  const data = await categoryService.deleteCategory(id);
  sendResponse(res, {
    status: status9.OK,
    success: true,
    message: "Category deleted successfully",
    data
  });
});
var categoryController = {
  createCategory: createCategory2,
  getAllCategories: getAllCategories2,
  getCategoryById: getCategoryById2,
  getCategoryBySlug: getCategoryBySlug2,
  updateCategory: updateCategory2,
  deleteCategory: deleteCategory2
};

// src/modules/category/category.route.ts
import { Role as Role8 } from "@prisma/client";

// src/zod/category.validation.ts
import { z as z2 } from "zod";
var createCategorySchema = z2.object({
  body: z2.object({
    name: z2.string().min(2, "Category name is required").max(100),
    slug: z2.string().min(2).max(100).regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers and dashes"),
    image: z2.string().url("Image must be a valid URL"),
    parentId: z2.string().min(1).optional()
  })
});
var updateCategorySchema = z2.object({
  body: z2.object({
    name: z2.string().min(2).max(100).optional(),
    slug: z2.string().min(2).max(100).regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers and dashes").optional(),
    image: z2.string().url().optional(),
    parentId: z2.string().min(1).nullable().optional(),
    isActive: z2.boolean().optional()
  })
});
var categoryValidation = {
  createCategorySchema,
  updateCategorySchema
};

// src/modules/category/category.route.ts
var router3 = Router3();
router3.get("/", categoryController.getAllCategories);
router3.get("/slug/:slug", categoryController.getCategoryBySlug);
router3.get("/:id", categoryController.getCategoryById);
router3.post("/", checkAuth(Role8.SUPER_ADMIN), validateRequest(categoryValidation.createCategorySchema), categoryController.createCategory);
router3.patch("/:id", checkAuth(Role8.SUPER_ADMIN), validateRequest(categoryValidation.updateCategorySchema), categoryController.updateCategory);
router3.delete("/:id", checkAuth(Role8.SUPER_ADMIN), categoryController.deleteCategory);
var categoryRoutes = router3;

// src/modules/payment/payment.route.ts
import { Router as Router4 } from "express";
import express from "express";
import rateLimit2 from "express-rate-limit";
import { Role as Role10 } from "@prisma/client";

// src/modules/payment/payment.controller.ts
import status14 from "http-status";

// src/modules/payment/payment.config.ts
import status10 from "http-status";
import Stripe from "stripe";
var envValue = (name) => {
  const value = process.env[name]?.trim();
  if (!value || /^your[_-]/i.test(value) || /placeholder/i.test(value)) {
    return;
  }
  return value;
};
var notConfigured = (missing) => new AppError(status10.SERVICE_UNAVAILABLE, `payment not configured (missing: ${missing.join(", ")})`);
var frontendUrl = () => (process.env.FRONTEND_URL || envVars.FRONTEND_URL).replace(/\/+$/, "");
var backendUrl = () => (process.env.BACKEND_URL || process.env.APP_URL || envVars.APP_URL).replace(/\/+$/, "");
var stripeClient = null;
var getStripe = () => {
  const secretKey = envValue("STRIPE_SECRET_KEY");
  if (!secretKey)
    throw notConfigured(["STRIPE_SECRET_KEY"]);
  if (!stripeClient)
    stripeClient = new Stripe(secretKey);
  return stripeClient;
};
var getStripeWebhookSecret = () => {
  const secret = envValue("STRIPE_WEBHOOK_SECRET");
  if (!secret)
    throw notConfigured(["STRIPE_WEBHOOK_SECRET"]);
  return secret;
};
var getBkashConfig = () => {
  const appKey = envValue("BKASH_APP_KEY");
  const appSecret = envValue("BKASH_APP_SECRET");
  const username = envValue("BKASH_USERNAME");
  const password = envValue("BKASH_PASSWORD");
  const missing = [];
  if (!appKey)
    missing.push("BKASH_APP_KEY");
  if (!appSecret)
    missing.push("BKASH_APP_SECRET");
  if (!username)
    missing.push("BKASH_USERNAME");
  if (!password)
    missing.push("BKASH_PASSWORD");
  if (missing.length > 0)
    throw notConfigured(missing);
  const isLive = ["true", "1", "yes"].includes((process.env.BKASH_IS_LIVE || "").trim().toLowerCase());
  return {
    appKey,
    appSecret,
    username,
    password,
    isLive,
    baseUrl: isLive ? "https://tokenized.pay.bka.sh/v1.2.0-beta" : "https://tokenized.sandbox.bka.sh/v1.2.0-beta"
  };
};
var logPaymentError = (context, error, meta = {}) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[payment] ${context}: ${message}`, meta);
};
var logPaymentInfo = (context, meta = {}) => {
  console.log(`[payment] ${context}`, meta);
};

// src/modules/payment/payment.service.ts
init_prisma();
import { randomBytes } from "crypto";
import status13 from "http-status";
import { PaymentMethod as PaymentMethod2 } from "@prisma/client";

// src/modules/order/order.service.ts
init_prisma();
import status12 from "http-status";
import {
  OrderStatus as OrderStatus2,
  PaymentMethod,
  PaymentStatus,
  Prisma as Prisma5,
  ProductStatus as ProductStatus4,
  Role as Role9,
  SellerEarningStatus as SellerEarningStatus2
} from "@prisma/client";

// src/modules/coupon/coupon.service.ts
init_prisma();
import status11 from "http-status";
import { CouponType, Prisma as Prisma3 } from "@prisma/client";
var normalizeCode = (code) => code.trim().toUpperCase();
var calculateDiscount = (coupon, subtotal) => {
  const sub = new Prisma3.Decimal(subtotal);
  const raw = coupon.type === CouponType.PERCENT ? sub.mul(coupon.value).div(100) : new Prisma3.Decimal(coupon.value);
  return Prisma3.Decimal.min(raw, sub).toDecimalPlaces(2, Prisma3.Decimal.ROUND_HALF_UP);
};
var assertUsable = (coupon, subtotal) => {
  if (!coupon)
    throw new AppError(status11.NOT_FOUND, "Coupon code not found");
  if (!coupon.isActive)
    throw new AppError(status11.BAD_REQUEST, "This coupon is not active");
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now())
    throw new AppError(status11.BAD_REQUEST, "This coupon has expired");
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
    throw new AppError(status11.BAD_REQUEST, "This coupon usage limit is reached");
  if (subtotal.lessThan(coupon.minOrder))
    throw new AppError(status11.BAD_REQUEST, `This coupon needs a minimum order of ${coupon.minOrder.toString()}`);
  return coupon;
};
var validateCoupon = async (code, subtotal) => {
  const sub = new Prisma3.Decimal(subtotal).toDecimalPlaces(2);
  const coupon = await prisma.coupon.findUnique({
    where: { code: normalizeCode(code) }
  });
  assertUsable(coupon, sub);
  const discountAmount = calculateDiscount(coupon, sub);
  return {
    code: coupon.code,
    type: coupon.type,
    value: Number(coupon.value),
    subtotal: Number(sub),
    discountAmount: Number(discountAmount),
    totalAfterDiscount: Number(sub.minus(discountAmount))
  };
};
var applyCouponInTransaction = async (tx, code, subtotal) => {
  const coupon = await tx.coupon.findUnique({
    where: { code: normalizeCode(code) }
  });
  assertUsable(coupon, subtotal);
  const claimed = await tx.coupon.updateMany({
    where: {
      id: coupon.id,
      isActive: true,
      ...coupon.usageLimit !== null ? { usedCount: { lt: coupon.usageLimit } } : {}
    },
    data: { usedCount: { increment: 1 } }
  });
  if (claimed.count !== 1) {
    throw new AppError(status11.CONFLICT, "This coupon usage limit is reached");
  }
  return {
    code: coupon.code,
    discountAmount: calculateDiscount(coupon, subtotal)
  };
};
var listCoupons = () => prisma.coupon.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
var createCoupon = async (payload) => {
  const code = normalizeCode(payload.code);
  const existing = await prisma.coupon.findUnique({ where: { code } });
  if (existing)
    throw new AppError(status11.CONFLICT, "A coupon with this code already exists");
  const coupon = await prisma.coupon.create({
    data: {
      code,
      type: payload.type,
      value: payload.value,
      minOrder: payload.minOrder ?? 0,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
      usageLimit: payload.usageLimit ?? null,
      isActive: payload.isActive ?? true
    }
  });
  if (coupon.isActive) {
    await notifyAllUsers({
      type: "COUPON_CREATED",
      title: "New coupon available",
      message: `Use code ${coupon.code} at checkout to get your discount.`,
      link: "/products",
      dedupeKey: `coupon:${coupon.id}:created`
    }, { promotionsOnly: true });
  }
  return coupon;
};
var updateCoupon = async (id, payload) => {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing)
    throw new AppError(status11.NOT_FOUND, "Coupon not found");
  return prisma.coupon.update({
    where: { id },
    data: {
      ...payload.type ? { type: payload.type } : {},
      ...payload.value !== undefined ? { value: payload.value } : {},
      ...payload.minOrder !== undefined ? { minOrder: payload.minOrder } : {},
      ...payload.expiresAt !== undefined ? { expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null } : {},
      ...payload.usageLimit !== undefined ? { usageLimit: payload.usageLimit } : {},
      ...payload.isActive !== undefined ? { isActive: payload.isActive } : {}
    }
  });
};
var deleteCoupon = async (id) => {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing)
    throw new AppError(status11.NOT_FOUND, "Coupon not found");
  await prisma.coupon.delete({ where: { id } });
  return { id };
};
var couponService = {
  validateCoupon,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  calculateDiscount,
  applyCouponInTransaction
};

// src/modules/site-setting/site-setting.service.ts
init_prisma();
import { FestivalTheme, Prisma as Prisma4 } from "@prisma/client";
var SETTINGS_CACHE_KEY = "site-settings:v1";
var THEME_CACHE_KEY = "site-theme:v1";
var invalidateSettingsCache = async () => {
  await Promise.all([cacheDel(SETTINGS_CACHE_KEY), cacheDel(THEME_CACHE_KEY)]);
};
var getTheme = async () => {
  const cached = await cacheGet(THEME_CACHE_KEY);
  if (cached)
    return cached;
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "site" },
    select: { festivalTheme: true, bannerText: true }
  });
  const theme = {
    festivalTheme: setting?.festivalTheme ?? FestivalTheme.NORMAL,
    bannerText: setting?.bannerText ?? null
  };
  await cacheSet(THEME_CACHE_KEY, theme, 60);
  return theme;
};
var FESTIVAL_NAMES = {
  EID: "Eid",
  CHRISTMAS: "Christmas",
  HALLOWEEN: "Halloween",
  BLACK_FRIDAY: "Black Friday",
  CYBER_MONDAY: "Cyber Monday",
  NEW_YEAR: "New Year",
  VALENTINES_DAY: "Valentine's Day",
  EASTER: "Easter",
  RAMADAN: "Ramadan",
  DIWALI: "Diwali",
  BOXING_DAY: "Boxing Day",
  MOTHERS_DAY: "Mother's Day",
  SUMMER_SALE: "Summer Sale"
};
var notifyFestivalLaunch = async (previous, next, bannerText) => {
  if (!next || next === FestivalTheme.NORMAL || next === previous)
    return;
  const name = FESTIVAL_NAMES[next] ?? String(next).split("_").join(" ");
  await notifyAllUsers({
    type: "FESTIVAL_LAUNCH",
    title: `${name} festival is live`,
    message: bannerText?.trim() || `Our ${name} festival offer is now live on Opperd.`,
    link: "/products",
    dedupeKey: `festival:${next}:${Date.now()}`
  });
};
var updateTheme = async (payload) => {
  const previous = await prisma.siteSetting.findUnique({
    where: { id: "site" },
    select: { festivalTheme: true }
  });
  const setting = await prisma.siteSetting.upsert({
    where: { id: "site" },
    create: {
      id: "site",
      festivalTheme: payload.festivalTheme,
      bannerText: payload.bannerText ?? null
    },
    update: {
      festivalTheme: payload.festivalTheme,
      ...payload.bannerText !== undefined ? { bannerText: payload.bannerText } : {}
    }
  });
  await invalidateSettingsCache();
  await notifyFestivalLaunch(previous?.festivalTheme, setting.festivalTheme, setting.bannerText);
  return {
    festivalTheme: setting.festivalTheme,
    bannerText: setting.bannerText
  };
};
var defaultSiteSettings = () => ({
  siteName: "Opperd",
  contactEmail: null,
  contactPhone: null,
  commissionPercent: envVars.PLATFORM_COMMISSION_PERCENT,
  deliveryCharge: 0,
  festivalTheme: FestivalTheme.NORMAL,
  bannerText: null
});
var serializeSiteSettings = (setting) => {
  if (!setting)
    return defaultSiteSettings();
  return {
    siteName: setting.siteName || "Opperd",
    contactEmail: setting.contactEmail,
    contactPhone: setting.contactPhone,
    commissionPercent: setting.commissionPercent !== null ? Number(setting.commissionPercent) : envVars.PLATFORM_COMMISSION_PERCENT,
    deliveryCharge: Number(setting.deliveryCharge),
    festivalTheme: setting.festivalTheme,
    bannerText: setting.bannerText
  };
};
var getSiteSettings = async () => {
  try {
    const cached = await cacheGet(SETTINGS_CACHE_KEY);
    if (cached)
      return cached;
    const setting = await prisma.siteSetting.findUnique({
      where: { id: "site" }
    });
    const serialized = serializeSiteSettings(setting);
    await cacheSet(SETTINGS_CACHE_KEY, serialized, 60);
    return serialized;
  } catch (error) {
    console.warn("[site-settings] Falling back to defaults:", error);
    return defaultSiteSettings();
  }
};
var updateSiteSettings = async (payload) => {
  const data = {};
  if (payload.siteName !== undefined)
    data.siteName = payload.siteName.trim();
  if (payload.contactEmail !== undefined)
    data.contactEmail = payload.contactEmail?.trim() || null;
  if (payload.contactPhone !== undefined)
    data.contactPhone = payload.contactPhone?.trim() || null;
  if (payload.commissionPercent !== undefined)
    data.commissionPercent = payload.commissionPercent;
  if (payload.deliveryCharge !== undefined)
    data.deliveryCharge = payload.deliveryCharge;
  if (payload.festivalTheme !== undefined)
    data.festivalTheme = payload.festivalTheme;
  if (payload.bannerText !== undefined)
    data.bannerText = payload.bannerText?.trim() || null;
  const previous = await prisma.siteSetting.findUnique({
    where: { id: "site" },
    select: { festivalTheme: true }
  });
  const setting = await prisma.siteSetting.upsert({
    where: { id: "site" },
    create: {
      id: "site",
      siteName: payload.siteName?.trim() || "Opperd",
      contactEmail: payload.contactEmail?.trim() || null,
      contactPhone: payload.contactPhone?.trim() || null,
      commissionPercent: payload.commissionPercent ?? null,
      deliveryCharge: payload.deliveryCharge ?? 0,
      festivalTheme: payload.festivalTheme ?? FestivalTheme.NORMAL,
      bannerText: payload.bannerText?.trim() || null
    },
    update: data
  });
  await invalidateSettingsCache();
  await notifyFestivalLaunch(previous?.festivalTheme, setting.festivalTheme, setting.bannerText);
  return serializeSiteSettings(setting);
};
var getOrderPricing = async (client = prisma) => {
  try {
    if (client === prisma) {
      const settings = await getSiteSettings();
      return {
        commissionPercent: settings.commissionPercent,
        deliveryCharge: new Prisma4.Decimal(settings.deliveryCharge).toDecimalPlaces(2)
      };
    }
    const setting = await client.siteSetting.findUnique({
      where: { id: "site" },
      select: { commissionPercent: true, deliveryCharge: true }
    });
    return {
      commissionPercent: setting?.commissionPercent !== null && setting?.commissionPercent !== undefined ? Number(setting.commissionPercent) : envVars.PLATFORM_COMMISSION_PERCENT,
      deliveryCharge: new Prisma4.Decimal(setting?.deliveryCharge ?? 0).toDecimalPlaces(2)
    };
  } catch (error) {
    console.warn("[site-settings] Order pricing fallback to env:", error);
    return {
      commissionPercent: envVars.PLATFORM_COMMISSION_PERCENT,
      deliveryCharge: new Prisma4.Decimal(0)
    };
  }
};
var siteSettingService = {
  getTheme,
  updateTheme,
  getSiteSettings,
  updateSiteSettings,
  getOrderPricing
};

// src/modules/payment/currency.ts
var COUNTRY_CURRENCY = {
  BD: "BDT",
  DE: "EUR",
  AT: "EUR",
  FR: "EUR",
  ES: "EUR",
  IT: "EUR",
  NL: "EUR",
  PT: "EUR",
  IE: "EUR",
  BE: "EUR",
  FI: "EUR",
  GR: "EUR",
  LU: "EUR",
  MT: "EUR",
  SK: "EUR",
  SI: "EUR",
  EE: "EUR",
  LV: "EUR",
  LT: "EUR",
  HR: "EUR",
  CY: "EUR",
  ME: "EUR",
  AD: "EUR",
  MC: "EUR",
  SM: "EUR",
  VA: "EUR",
  GB: "GBP",
  US: "USD",
  CA: "CAD",
  AU: "AUD",
  NZ: "NZD",
  AE: "AED",
  SA: "SAR",
  QA: "QAR",
  KW: "KWD",
  OM: "OMR",
  BH: "BHD",
  JO: "JOD",
  LB: "LBP",
  IQ: "IQD",
  IL: "ILS",
  PS: "ILS",
  YE: "YER",
  SY: "SYP",
  EG: "EGP",
  AL: "ALL",
  MK: "MKD",
  RS: "RSD",
  BA: "BAM",
  BY: "BYN",
  MD: "MDL",
  IS: "ISK",
  LI: "CHF",
  CH: "CHF",
  SE: "SEK",
  NO: "NOK",
  DK: "DKK",
  PL: "PLN",
  CZ: "CZK",
  HU: "HUF",
  RO: "RON",
  BG: "BGN",
  UA: "UAH",
  RU: "RUB",
  TR: "TRY",
  CN: "CNY",
  TW: "TWD",
  HK: "HKD",
  JP: "JPY",
  KR: "KRW",
  IN: "INR",
  PK: "PKR",
  LK: "LKR",
  NP: "NPR",
  SG: "SGD",
  MY: "MYR",
  TH: "THB",
  ID: "IDR",
  PH: "PHP",
  VN: "VND",
  ZA: "ZAR",
  NG: "NGN",
  KE: "KES",
  BR: "BRL",
  MX: "MXN"
};
var FALLBACK_RATES = {
  USD: 1,
  BDT: 125,
  EUR: 0.93,
  GBP: 0.78,
  CAD: 1.43,
  AUD: 1.53,
  AED: 3.67,
  INR: 93,
  JPY: 162,
  CNY: 7.1,
  KRW: 1450,
  SGD: 1.3,
  MYR: 4.1,
  THB: 32,
  IDR: 16700,
  PHP: 59,
  VND: 26300,
  TRY: 42,
  CHF: 0.8,
  SEK: 9.4,
  NOK: 10.2,
  DKK: 7,
  PLN: 3.6,
  CZK: 20.8,
  HUF: 330,
  RON: 4.7,
  BGN: 1.82,
  UAH: 42,
  RUB: 79,
  ZAR: 16.7,
  NGN: 1450,
  KES: 129,
  EGP: 47.5,
  BRL: 5.5,
  MXN: 18,
  NZD: 1.72,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.31,
  PKR: 280,
  LKR: 308,
  NPR: 143,
  OMR: 0.38,
  BHD: 0.38,
  JOD: 0.71,
  LBP: 89500,
  IQD: 1310,
  ILS: 3.2,
  YER: 240,
  SYP: 13000,
  ALL: 83,
  MKD: 57,
  RSD: 109,
  BAM: 1.82,
  BYN: 3.3,
  MDL: 17,
  ISK: 138,
  TWD: 32,
  HKD: 7.8
};
var STRIPE_UNSUPPORTED = new Set([
  "BDT",
  "IQD",
  "LBP",
  "SYP",
  "YER",
  "BYN",
  "MDL",
  "MKD",
  "RSD",
  "BAM",
  "ALL",
  "PKR",
  "LKR",
  "NPR",
  "NGN",
  "KES",
  "UAH",
  "RUB"
]);
var ZERO_DECIMAL_CHARGE = new Set([
  "BDT",
  "JPY",
  "KRW",
  "VND",
  "IDR",
  "HUF",
  "ISK",
  "CLP",
  "UGX"
]);
var buyerCurrencyForCountry = (countryCode) => {
  if (!countryCode)
    return null;
  return COUNTRY_CURRENCY[countryCode.trim().toUpperCase()] ?? null;
};
var stripeChargeCurrency = (buyerCurrency) => {
  const code = buyerCurrency.toUpperCase();
  return code === "BDT" || STRIPE_UNSUPPORTED.has(code) ? "USD" : code;
};
var ratesCache = null;
var RATES_TTL_MS = 12 * 60 * 60 * 1000;
var getRates = async () => {
  if (ratesCache && Date.now() - ratesCache.at < RATES_TTL_MS) {
    return ratesCache.rates;
  }
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(5000)
    });
    const data = res.ok ? await res.json() : null;
    if (data?.rates?.USD && data.rates.BDT) {
      ratesCache = { rates: { ...FALLBACK_RATES, ...data.rates }, at: Date.now() };
      return ratesCache.rates;
    }
  } catch {}
  return FALLBACK_RATES;
};
var convertChargeTo = async (total, fromCurrency, targetCurrency) => {
  const currency = targetCurrency.toUpperCase();
  const from = fromCurrency.toUpperCase();
  if (currency === from)
    return { amount: total, currency, rate: 1 };
  const rates = await getRates();
  const fromRate = rates[from];
  const toRate = rates[currency];
  if (!fromRate || !toRate) {
    return { amount: total, currency: from, rate: 1 };
  }
  const rate = toRate / fromRate;
  const raw = total * rate;
  const amount = ZERO_DECIMAL_CHARGE.has(currency) ? Math.round(raw) : Math.round(raw * 100) / 100;
  return { amount, currency, rate };
};

// src/modules/order/order-risk.ts
import { createHash } from "crypto";
var normalizePhone = (raw) => {
  let digits = String(raw || "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+880"))
    digits = "0" + digits.slice(4);
  else if (digits.startsWith("880") && digits.length === 13)
    digits = "0" + digits.slice(3);
  else
    digits = digits.replace(/^\+/, "");
  return digits;
};
var isFakePattern = (digits) => {
  const local = digits.startsWith("0") ? digits.slice(1) : digits;
  if (/^(\d)\1+$/.test(local))
    return true;
  if ("0123456789".includes(local) || "9876543210".includes(local))
    return true;
  if (/^(\d{2,3})\1+$/.test(local))
    return true;
  if (/(\d{2})\1{3,}$/.test(local))
    return true;
  return false;
};
var validateOrderPhone = (raw, buyerCountryCode) => {
  const digits = normalizePhone(raw);
  const looksBd = buyerCountryCode?.toUpperCase() === "BD" || digits.startsWith("01") || String(raw).includes("+880");
  if (looksBd) {
    if (!/^01[3-9]\d{8}$/.test(digits))
      return null;
  } else if (!/^\d{7,15}$/.test(digits)) {
    return null;
  }
  if (isFakePattern(digits))
    return null;
  return digits;
};
var deviceFingerprint = (userAgent, acceptLanguage) => {
  if (!userAgent)
    return null;
  return createHash("sha256").update(`${userAgent}|${acceptLanguage || ""}`).digest("hex").slice(0, 32);
};
var riskLevelForScore = (score) => score >= 60 ? "HIGH" : score >= 30 ? "MEDIUM" : "LOW";

// src/modules/order/order.service.ts
var isAdmin2 = (role) => role === Role9.SUPER_ADMIN || role === Role9.CX_ADMIN;
var orderInclude = {
  items: {
    include: {
      product: {
        select: { id: true, productTitle: true, thumbnail: true, images: true, status: true }
      },
      seller: { select: { id: true, name: true, email: true } }
    }
  },
  buyer: { select: { id: true, name: true, email: true } },
  payments: {
    select: {
      id: true,
      amount: true,
      currency: true,
      status: true,
      method: true,
      transactionId: true,
      createdAt: true,
      refundedAt: true
    },
    orderBy: { createdAt: "desc" }
  },
  statusHistory: {
    select: { status: true, createdAt: true },
    orderBy: { createdAt: "asc" }
  }
};
var serializeOrder = (order) => ({
  ...order,
  isRealOrder: order.payments.some((p) => p.status === PaymentStatus.COMPLETED && Boolean(p.transactionId)),
  transactionId: order.payments.find((p) => p.status === PaymentStatus.COMPLETED && p.transactionId)?.transactionId ?? null,
  paymentStatus: order.payments.some((p) => p.status === PaymentStatus.REFUNDED) ? "REFUNDED" : order.status === OrderStatus2.CANCELLED ? "CANCELLED" : order.paidAt || order.payments.some((p) => p.status === PaymentStatus.COMPLETED) ? "PAID" : "PENDING"
});
var calculateCommission = (grossAmount, commissionPercent = envVars.PLATFORM_COMMISSION_PERCENT) => {
  const gross = new Prisma5.Decimal(grossAmount);
  const commissionAmount = gross.mul(commissionPercent).div(100).toDecimalPlaces(2, Prisma5.Decimal.ROUND_HALF_UP);
  const sellerAmount = gross.minus(commissionAmount).toDecimalPlaces(2);
  return {
    grossAmount: gross.toDecimalPlaces(2),
    commissionPercent: new Prisma5.Decimal(commissionPercent),
    commissionAmount,
    sellerAmount
  };
};
var orderNotifications = (order, event) => {
  const link = `/orders/${order.id}`;
  const firstTitle = order.items[0]?.productTitle ?? "your order";
  const buyerText = {
    placed: ["Order placed", `Your order for ${firstTitle} has been placed.`],
    paid: ["Payment successful", `Payment for ${firstTitle} is complete.`],
    processing: ["Order confirmed", `${firstTitle} is being prepared for delivery.`],
    shipped: ["Order shipped", `${firstTitle} is on its way.`],
    out_for_delivery: ["Out for delivery", `${firstTitle} will arrive soon.`],
    delivered: ["Order delivered", `${firstTitle} has been delivered.`],
    completed: ["Order completed", `Your order for ${firstTitle} is complete.`],
    cancelled: ["Order cancelled", `Your order for ${firstTitle} was cancelled.`]
  }[event];
  const inputs = [
    {
      userId: order.buyerId,
      type: `ORDER_${event.toUpperCase()}`,
      title: buyerText[0],
      message: buyerText[1],
      link,
      dedupeKey: `order:${order.id}:${event}:buyer`
    }
  ];
  const sellerTexts = {
    placed: ["New order received", (t) => `${t} has a new order.`],
    paid: ["Product sold", (t) => `${t} has been sold and paid for.`],
    processing: ["Order confirmed", (t) => `The order for ${t} is being prepared.`],
    shipped: ["Order shipped", (t) => `${t} has been shipped.`],
    out_for_delivery: ["Out for delivery", (t) => `${t} is out for delivery.`],
    delivered: ["Order delivered", (t) => `${t} has been delivered to the buyer.`],
    completed: ["Order completed", (t) => `The order for ${t} is complete.`],
    cancelled: ["Order cancelled", (t) => `The order for ${t} was cancelled.`]
  };
  const sellerText = sellerTexts[event];
  for (const item of order.items) {
    inputs.push({
      userId: item.sellerId,
      type: event === "placed" ? "PRODUCT_ORDERED" : event === "paid" ? "PRODUCT_SOLD" : `ORDER_${event.toUpperCase()}`,
      title: sellerText[0],
      message: sellerText[1](item.productTitle),
      link,
      dedupeKey: `order:${order.id}:${event}:seller:${item.id}`
    });
  }
  return inputs;
};
var createOrder = async (buyerId, payload, meta = {}) => {
  const productIds = payload.items.map((item) => item.productId);
  const normalizedPhone = validateOrderPhone(payload.shippingPhone, payload.buyerCountryCode);
  if (!normalizedPhone) {
    throw new AppError(status12.BAD_REQUEST, "Please enter a valid mobile number (e.g. 01XXXXXXXXX).");
  }
  const blocked = await prisma.blockedPhone.findUnique({
    where: { phone: normalizedPhone }
  });
  if (blocked) {
    throw new AppError(status12.FORBIDDEN, "This phone number is blocked from placing orders. Please contact support.");
  }
  const pricing = await getOrderPricing();
  await getRates();
  const order = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: productIds }, isDeleted: false }
    });
    if (products.length !== productIds.length) {
      throw new AppError(status12.NOT_FOUND, "One or more products not found");
    }
    for (const product of products) {
      const wanted = payload.items.find((item) => item.productId === product.id)?.quantity ?? 1;
      if (product.status !== ProductStatus4.ACTIVE || product.quantity < wanted) {
        throw new AppError(status12.CONFLICT, `"${product.productTitle}" is not available for order (status: ${product.status})`);
      }
      if (product.sellerId === buyerId) {
        throw new AppError(status12.BAD_REQUEST, "You cannot order your own product");
      }
    }
    const currencies = new Set(products.map((p) => p.currency));
    if (currencies.size > 1) {
      throw new AppError(status12.BAD_REQUEST, "All products in one order must have the same currency");
    }
    const currency = products[0].currency;
    const items = payload.items.map((item) => {
      const product = products.find((p) => p.id === item.productId);
      const unitPrice = new Prisma5.Decimal(product.price);
      return {
        productId: product.id,
        sellerId: product.sellerId,
        productTitle: product.productTitle,
        unitPrice,
        quantity: item.quantity,
        totalPrice: unitPrice.mul(item.quantity).toDecimalPlaces(2)
      };
    });
    const subtotal = items.reduce((sum, item) => sum.plus(item.totalPrice), new Prisma5.Decimal(0)).toDecimalPlaces(2);
    const shippingFee = pricing.deliveryCharge;
    let couponCode = null;
    let discountAmount = new Prisma5.Decimal(0);
    if (payload.couponCode) {
      const applied = await applyCouponInTransaction(tx, payload.couponCode, subtotal);
      couponCode = applied.code;
      discountAmount = applied.discountAmount;
    }
    const totalAmount = subtotal.plus(shippingFee).minus(discountAmount).toDecimalPlaces(2);
    for (const item of items) {
      const decremented = await tx.product.updateMany({
        where: {
          id: item.productId,
          status: ProductStatus4.ACTIVE,
          quantity: { gte: item.quantity }
        },
        data: { quantity: { decrement: item.quantity } }
      });
      if (decremented.count !== 1) {
        throw new AppError(status12.CONFLICT, "One or more products just went out of stock");
      }
      await tx.product.updateMany({
        where: { id: item.productId, quantity: { lte: 0 } },
        data: { quantity: 0, status: ProductStatus4.OUT_OF_STOCK }
      });
    }
    const buyerCurrency = buyerCurrencyForCountry(payload.buyerCountryCode) ?? currency;
    const paymentMethod = payload.paymentMethod === PaymentMethod.STRIPE ? PaymentMethod.STRIPE : payload.paymentMethod === PaymentMethod.BKASH ? PaymentMethod.BKASH : buyerCurrency === "BDT" ? PaymentMethod.BKASH : PaymentMethod.STRIPE;
    const charge = await convertChargeTo(Number(totalAmount), currency, paymentMethod === PaymentMethod.BKASH ? "BDT" : stripeChargeCurrency(buyerCurrency));
    const now = Date.now();
    const hourAgo = new Date(now - 60 * 60 * 1000);
    const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const [buyer, samePhoneHour, sameBuyerDay, sameIpHour, sameDeviceDay, badHistory] = await Promise.all([
      tx.user.findUnique({
        where: { id: buyerId },
        select: { emailVerified: true, createdAt: true }
      }),
      tx.order.count({ where: { normalizedPhone, createdAt: { gte: hourAgo } } }),
      tx.order.count({ where: { buyerId, createdAt: { gte: dayAgo } } }),
      meta.ip ? tx.order.count({ where: { buyerIp: meta.ip, createdAt: { gte: hourAgo } } }) : Promise.resolve(0),
      meta.deviceFingerprint ? tx.order.count({
        where: { deviceFingerprint: meta.deviceFingerprint, createdAt: { gte: dayAgo } }
      }) : Promise.resolve(0),
      tx.order.count({
        where: {
          createdAt: { gte: monthAgo },
          OR: [
            { normalizedPhone },
            { shippingAddress: payload.shippingAddress, shippingCity: payload.shippingCity }
          ],
          status: { in: [OrderStatus2.CANCELLED, OrderStatus2.PENDING] }
        }
      })
    ]);
    let riskScore = 0;
    const riskReasons = [];
    if (samePhoneHour >= 2) {
      riskScore += 35;
      riskReasons.push("Same phone placed multiple orders within 1 hour");
    } else if (samePhoneHour === 1) {
      riskScore += 15;
      riskReasons.push("Same phone ordered again within 1 hour");
    }
    if (sameBuyerDay >= 3) {
      riskScore += 25;
      riskReasons.push("Same account placed many orders within 24 hours");
    }
    if (sameIpHour >= 3) {
      riskScore += 25;
      riskReasons.push("Many orders from the same IP within 1 hour");
    }
    if (sameDeviceDay >= 3) {
      riskScore += 20;
      riskReasons.push("Many orders from the same device within 24 hours");
    }
    if (badHistory >= 3) {
      riskScore += 30;
      riskReasons.push("Repeated cancelled/unpaid orders from this phone or address");
    } else if (badHistory >= 1) {
      riskScore += 10;
      riskReasons.push("Previous cancelled/unpaid order from this phone or address");
    }
    if (buyer && !buyer.emailVerified) {
      riskScore += 15;
      riskReasons.push("Buyer email is not verified");
    }
    const accountAgeDays = buyer ? (now - buyer.createdAt.getTime()) / 86400000 : 999;
    const chargedBdt = charge.currency === "BDT" ? charge.amount : Number(totalAmount);
    if (accountAgeDays < 7 && chargedBdt >= 1e4) {
      riskScore += 25;
      riskReasons.push("New account with a large order amount");
    }
    riskScore = Math.min(riskScore, 100);
    return tx.order.create({
      data: {
        buyerId,
        status: OrderStatus2.PENDING,
        paymentMethod,
        currency,
        subtotal,
        shippingFee,
        couponCode,
        discountAmount,
        totalAmount,
        buyerCountry: payload.buyerCountryCode?.toUpperCase() ?? null,
        chargedAmount: charge.amount,
        chargedCurrency: charge.currency,
        exchangeRate: charge.rate,
        shippingName: payload.shippingName,
        shippingPhone: payload.shippingPhone,
        shippingAddress: payload.shippingAddress,
        shippingCity: payload.shippingCity,
        shippingCountry: payload.shippingCountry,
        shippingPostalCode: payload.shippingPostalCode,
        note: payload.note,
        normalizedPhone,
        buyerIp: meta.ip ?? null,
        deviceFingerprint: meta.deviceFingerprint ?? null,
        riskScore,
        riskLevel: riskLevelForScore(riskScore),
        riskReasons,
        items: { create: items },
        statusHistory: { create: { status: OrderStatus2.PENDING } }
      },
      include: orderInclude
    });
  });
  await Promise.all([
    notifyUsers(orderNotifications(order, "placed")),
    notifyAdmins({
      type: "ORDER_PLACED",
      title: "New order placed",
      message: `A customer placed an order for ${order.items[0]?.productTitle ?? "a product"}.`,
      link: "/manage-orders",
      dedupeKey: `order:${order.id}:placed`
    }),
    bumpCacheVersion(PRODUCT_CACHE_NAMESPACE)
  ]);
  return serializeOrder(order);
};
var getMyOrders = async (buyerId, query = {}) => {
  const { page, limit, skip, take } = getPagination(query, 10);
  const where = { buyerId };
  if (typeof query.status === "string" && Object.values(OrderStatus2).includes(query.status)) {
    where.status = query.status;
  }
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      skip,
      take
    }),
    prisma.order.count({ where })
  ]);
  return {
    data: orders.map(serializeOrder),
    meta: buildPaginationMeta(total, page, limit)
  };
};
var getAllOrders = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query, 20);
  const where = {};
  if (typeof query.status === "string" && Object.values(OrderStatus2).includes(query.status)) {
    where.status = query.status;
  }
  if (typeof query.riskLevel === "string" && ["LOW", "MEDIUM", "HIGH"].includes(query.riskLevel)) {
    where.riskLevel = query.riskLevel;
  }
  if (query.realOnly === "true") {
    where.payments = {
      some: { status: PaymentStatus.COMPLETED, transactionId: { not: null } }
    };
  }
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      skip,
      take
    }),
    prisma.order.count({ where })
  ]);
  return {
    data: orders.map(serializeOrder),
    meta: buildPaginationMeta(total, page, limit)
  };
};
var blockPhone = async (adminId, phone, reason) => {
  const normalized = validateOrderPhone(phone, "BD") ?? phone.replace(/[^\d]/g, "");
  return prisma.blockedPhone.upsert({
    where: { phone: normalized },
    update: { reason, blockedById: adminId },
    create: { phone: normalized, reason, blockedById: adminId }
  });
};
var unblockPhone = async (phone) => {
  const normalized = validateOrderPhone(phone, "BD") ?? phone.replace(/[^\d]/g, "");
  await prisma.blockedPhone.deleteMany({ where: { phone: normalized } });
  return { phone: normalized, blocked: false };
};
var listBlockedPhones = async () => prisma.blockedPhone.findMany({ orderBy: { createdAt: "desc" } });
var getOrderById = async (id, user) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: orderInclude
  });
  if (!order) {
    throw new AppError(status12.NOT_FOUND, "Order not found");
  }
  const isBuyer = order.buyerId === user.id;
  const isSeller = order.items.some((item) => item.sellerId === user.id);
  if (!isBuyer && !isSeller && !isAdmin2(user.role)) {
    throw new AppError(status12.FORBIDDEN, "You cannot view this order");
  }
  return serializeOrder(order);
};
var markOrderPaid = async (orderId, paymentInfo = {}) => {
  const pricing = await getOrderPricing();
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });
    if (!order) {
      throw new AppError(status12.NOT_FOUND, "Order not found");
    }
    if (order.status === OrderStatus2.CANCELLED) {
      throw new AppError(status12.CONFLICT, "Cannot pay for a cancelled order");
    }
    const expectedAmount = Number(order.chargedAmount ?? order.totalAmount);
    const expectedCurrency = order.chargedCurrency ?? order.currency;
    if (paymentInfo.amount !== undefined && Math.abs(paymentInfo.amount - expectedAmount) > 0.01) {
      throw new AppError(status12.CONFLICT, "Paid amount does not match order total");
    }
    if (paymentInfo.currency && paymentInfo.currency !== expectedCurrency) {
      throw new AppError(status12.CONFLICT, "Paid currency does not match order currency");
    }
    let existingPayment = paymentInfo.transactionId ? await tx.payment.findUnique({
      where: { transactionId: paymentInfo.transactionId }
    }) : null;
    if (existingPayment && existingPayment.orderId !== orderId) {
      throw new AppError(status12.CONFLICT, "Transaction already used for another order");
    }
    if (!existingPayment) {
      existingPayment = await tx.payment.findFirst({
        where: { orderId, status: PaymentStatus.COMPLETED }
      });
    }
    if (!existingPayment) {
      await tx.payment.create({
        data: {
          buyerId: order.buyerId,
          orderId: order.id,
          amount: paymentInfo.amount ?? expectedAmount,
          currency: paymentInfo.currency ?? expectedCurrency,
          status: PaymentStatus.COMPLETED,
          method: paymentInfo.method ?? order.paymentMethod,
          transactionId: paymentInfo.transactionId,
          gatewayResponse: paymentInfo.gatewayResponse ?? undefined
        }
      });
    } else if (existingPayment.status !== PaymentStatus.COMPLETED) {
      await tx.payment.update({
        where: { id: existingPayment.id },
        data: {
          status: PaymentStatus.COMPLETED,
          ...paymentInfo.method ? { method: paymentInfo.method } : {},
          ...paymentInfo.gatewayResponse ? {
            gatewayResponse: paymentInfo.gatewayResponse
          } : {}
        }
      });
    }
    await tx.order.update({
      where: { id: orderId },
      data: {
        ...order.status === OrderStatus2.PENDING ? { status: OrderStatus2.PAID } : {},
        ...order.paidAt ? {} : { paidAt: new Date },
        ...paymentInfo.method ? { paymentMethod: paymentInfo.method } : {}
      }
    });
    const paidHistory = await tx.orderStatusHistory.findFirst({
      where: { orderId, status: OrderStatus2.PAID }
    });
    if (!paidHistory) {
      await tx.orderStatusHistory.create({
        data: { orderId, status: OrderStatus2.PAID }
      });
    }
    for (const item of order.items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { status: true, quantity: true }
      });
      if (product?.status === ProductStatus4.RESERVED) {
        const remaining = Math.max(0, product.quantity - item.quantity);
        await tx.product.update({
          where: { id: item.productId },
          data: {
            quantity: remaining,
            status: remaining <= 0 ? ProductStatus4.OUT_OF_STOCK : ProductStatus4.ACTIVE
          }
        });
      }
    }
    for (const item of order.items) {
      const existing = await tx.sellerEarning.findUnique({
        where: { orderItemId: item.id }
      });
      if (existing)
        continue;
      const commission = calculateCommission(item.totalPrice, pricing.commissionPercent);
      await tx.sellerEarning.create({
        data: {
          sellerId: item.sellerId,
          orderId: order.id,
          orderItemId: item.id,
          grossAmount: commission.grossAmount,
          commissionPercent: commission.commissionPercent,
          commissionAmount: commission.commissionAmount,
          sellerAmount: commission.sellerAmount,
          currency: order.currency,
          status: SellerEarningStatus2.PENDING
        }
      });
    }
    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderInclude
    });
  });
  await Promise.all([
    notifyUsers(orderNotifications(result, "paid")),
    notifyAdmins({
      type: "ORDER_PAID",
      title: "Order paid",
      message: `Payment received for ${result.items[0]?.productTitle ?? "an order"}.`,
      link: "/manage-orders",
      dedupeKey: `order:${result.id}:paid`
    }),
    bumpCacheVersion(PRODUCT_CACHE_NAMESPACE)
  ]);
  return serializeOrder(result);
};
var ALLOWED_TRANSITIONS = {
  PENDING: [OrderStatus2.PAID, OrderStatus2.CANCELLED],
  PAID: [OrderStatus2.PROCESSING, OrderStatus2.CANCELLED],
  PROCESSING: [OrderStatus2.SHIPPED, OrderStatus2.CANCELLED],
  SHIPPED: [OrderStatus2.OUT_FOR_DELIVERY],
  OUT_FOR_DELIVERY: [OrderStatus2.DELIVERED],
  DELIVERED: [OrderStatus2.COMPLETED],
  COMPLETED: [],
  CANCELLED: []
};
var updateOrderStatus = async (id, payload, actorRole) => {
  if (payload.status === OrderStatus2.CANCELLED && actorRole !== Role9.SUPER_ADMIN) {
    throw new AppError(status12.FORBIDDEN, "Only Super Admin can cancel or refund an order");
  }
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true }
  });
  if (!order) {
    throw new AppError(status12.NOT_FOUND, "Order not found");
  }
  if (order.status === payload.status) {
    if (payload.trackingNumber) {
      const updated = await prisma.order.update({
        where: { id },
        data: { trackingNumber: payload.trackingNumber },
        include: orderInclude
      });
      return serializeOrder(updated);
    }
    throw new AppError(status12.BAD_REQUEST, `Order is already ${payload.status}`);
  }
  if (!ALLOWED_TRANSITIONS[order.status].includes(payload.status)) {
    throw new AppError(status12.BAD_REQUEST, `Cannot change order status from ${order.status} to ${payload.status}`);
  }
  if (payload.status === OrderStatus2.PAID) {
    return markOrderPaid(id, { method: order.paymentMethod });
  }
  const updated = await prisma.$transaction(async (tx) => {
    if (payload.status === OrderStatus2.CANCELLED) {
      for (const item of order.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { status: true, quantity: true }
        });
        if (!product)
          continue;
        if (product.status === ProductStatus4.RESERVED || product.status === ProductStatus4.SOLD) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              quantity: Math.max(1, product.quantity),
              status: ProductStatus4.ACTIVE
            }
          });
        } else if (product.status === ProductStatus4.ACTIVE || product.status === ProductStatus4.OUT_OF_STOCK) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              quantity: { increment: item.quantity },
              status: ProductStatus4.ACTIVE
            }
          });
        }
      }
      await tx.sellerEarning.updateMany({
        where: { orderId: id, status: { not: SellerEarningStatus2.PAID } },
        data: { status: SellerEarningStatus2.CANCELLED }
      });
      await tx.payment.updateMany({
        where: { orderId: id, status: PaymentStatus.COMPLETED },
        data: { status: PaymentStatus.REFUNDED, refundedAt: new Date }
      });
    }
    if (payload.status === OrderStatus2.COMPLETED) {
      await tx.sellerEarning.updateMany({
        where: { orderId: id, status: SellerEarningStatus2.PENDING },
        data: { status: SellerEarningStatus2.AVAILABLE }
      });
    }
    await tx.orderStatusHistory.create({
      data: { orderId: id, status: payload.status }
    });
    return tx.order.update({
      where: { id },
      data: {
        status: payload.status,
        ...payload.trackingNumber ? { trackingNumber: payload.trackingNumber } : {}
      },
      include: orderInclude
    });
  });
  const event = payload.status.toLowerCase();
  await Promise.all([
    notifyUsers(orderNotifications(updated, event)),
    notifyAdmins({
      type: `ORDER_${payload.status}`,
      title: `Order ${event.replace(/_/g, " ")}`,
      message: `Order for ${updated.items[0]?.productTitle ?? "a product"} is now ${event.replace(/_/g, " ")}.`,
      link: "/manage-orders",
      dedupeKey: `order:${updated.id}:${event}`
    }),
    bumpCacheVersion(PRODUCT_CACHE_NAMESPACE)
  ]);
  return serializeOrder(updated);
};
var orderService = {
  createOrder,
  blockPhone,
  unblockPhone,
  listBlockedPhones,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  markOrderPaid,
  calculateCommission
};

// src/modules/payment/payment.service.ts
var db = prisma;
var ZERO_DECIMAL = new Set(["JPY", "KRW", "VND", "CLP", "ISK", "UGX"]);
var orderTotal = (order) => Number(order.totalAmount ?? order.total ?? order.amount ?? NaN);
var orderBuyerId = (order) => order.buyerId ?? order.userId ?? order.customerId;
var getPayableOrder = async (orderId, buyerId, method, buyerCountryCode) => {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order)
    throw new AppError(status13.NOT_FOUND, "Order not found");
  const ownerId = orderBuyerId(order);
  if (ownerId && ownerId !== buyerId) {
    throw new AppError(status13.FORBIDDEN, "This order does not belong to you");
  }
  if (order.status === "CANCELLED") {
    throw new AppError(status13.CONFLICT, "Cancelled order cannot be paid");
  }
  if (order.paymentStatus === "PAID" || order.status === "PAID") {
    throw new AppError(status13.CONFLICT, "Order is already paid");
  }
  const total = orderTotal(order);
  if (!Number.isFinite(total) || total <= 0) {
    throw new AppError(status13.BAD_REQUEST, "Order total is invalid");
  }
  const completed = await db.payment.findFirst({
    where: { orderId, status: "COMPLETED" }
  });
  if (completed) {
    throw new AppError(status13.CONFLICT, "Order is already paid");
  }
  const buyerCurrency = buyerCurrencyForCountry(buyerCountryCode) ?? buyerCurrencyForCountry(order.buyerCountry) ?? (order.currency || "BDT").toUpperCase();
  const targetCurrency = method === "BKASH" ? "BDT" : stripeChargeCurrency(buyerCurrency);
  if (order.chargedAmount != null && order.chargedCurrency?.toUpperCase() === targetCurrency) {
    return {
      order,
      total: Number(order.chargedAmount),
      currency: targetCurrency
    };
  }
  const charge = await convertChargeTo(total, (order.currency || "BDT").toUpperCase(), targetCurrency);
  await db.order.update({
    where: { id: orderId },
    data: {
      buyerCountry: buyerCountryCode?.toUpperCase() ?? order.buyerCountry ?? null,
      chargedAmount: charge.amount,
      chargedCurrency: charge.currency,
      exchangeRate: charge.rate,
      paymentMethod: method
    }
  });
  return { order, total: charge.amount, currency: charge.currency };
};
var createPendingPayment = async (args) => db.payment.create({
  data: {
    buyerId: args.buyerId,
    orderId: args.orderId,
    amount: args.amount,
    currency: args.currency.toUpperCase(),
    status: "PENDING",
    method: args.method,
    type: "PRODUCT_PURCHASE",
    ...args.transactionId ? { transactionId: args.transactionId } : {}
  }
});
var updatePayment = async (payment, data, gatewayPatch) => db.payment.update({
  where: { id: payment.id },
  data: {
    ...data,
    ...gatewayPatch ? {
      gatewayResponse: {
        ...payment.gatewayResponse ?? {},
        ...gatewayPatch
      }
    } : {}
  }
});
var PAYMENT_METHODS = new Set(Object.values(PaymentMethod2));
var syncOrderPaid = async (payment, gatewayPatch, extraData = {}) => {
  const orderId = payment.orderId;
  if (!orderId)
    return;
  const method = typeof extraData.method === "string" && PAYMENT_METHODS.has(extraData.method) ? extraData.method : PAYMENT_METHODS.has(payment.method) ? payment.method : undefined;
  const transactionId = typeof extraData.transactionId === "string" ? extraData.transactionId : payment.transactionId ?? undefined;
  try {
    await markOrderPaid(orderId, {
      method,
      transactionId,
      gatewayResponse: {
        ...payment.gatewayResponse ?? {},
        ...gatewayPatch
      },
      amount: Number(payment.amount),
      currency: payment.currency.toUpperCase()
    });
  } catch (error) {
    logPaymentError("markOrderPaid failed", error, {
      orderId,
      paymentId: payment.id
    });
  }
};
var markPaymentPaid = async (payment, gatewayPatch, extraData = {}) => {
  if (payment.status === "COMPLETED") {
    logPaymentInfo("duplicate paid callback ignored", {
      paymentId: payment.id,
      transactionId: payment.transactionId
    });
    await syncOrderPaid(payment, gatewayPatch, extraData);
    return { alreadyPaid: true };
  }
  await updatePayment(payment, { status: "COMPLETED", ...extraData }, { ...gatewayPatch, paidAt: new Date().toISOString() });
  await syncOrderPaid(payment, gatewayPatch, extraData);
  return { alreadyPaid: false };
};
var notifyPayment = async (payment, event) => {
  const text = {
    FAILED: ["Payment failed", "Your payment could not be completed. You can try again from your order."],
    CANCELLED: ["Payment cancelled", "Your payment was cancelled. You can try again from your order."],
    REFUNDED: ["Payment refunded", "Your payment has been refunded to your original payment method."]
  }[event];
  await notifyUsers([
    {
      userId: payment.buyerId,
      type: `PAYMENT_${event}`,
      title: text[0],
      message: text[1],
      link: payment.orderId ? `/orders/${payment.orderId}` : "/orders",
      dedupeKey: `payment:${payment.id}:${event.toLowerCase()}`
    }
  ]);
  await notifyAdmins({
    type: `PAYMENT_${event}`,
    title: text[0],
    message: `A customer payment was ${event.toLowerCase()}.`,
    link: "/manage-orders",
    dedupeKey: `payment:${payment.id}:${event.toLowerCase()}`
  });
};
var markPaymentStatus = async (payment, nextStatus, gatewayPatch) => {
  if (payment.status === "COMPLETED")
    return;
  await updatePayment(payment, { status: nextStatus }, gatewayPatch);
  await notifyPayment(payment, nextStatus);
};
var createStripeCheckout = async (orderId, buyer) => {
  const stripe = getStripe();
  const { total, currency } = await getPayableOrder(orderId, buyer.id, "STRIPE", buyer.countryCode);
  const payment = await createPendingPayment({
    orderId,
    buyerId: buyer.id,
    amount: total,
    currency,
    method: "STRIPE"
  });
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      client_reference_id: orderId,
      customer_email: buyer.email || undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: currency.toLowerCase(),
            unit_amount: ZERO_DECIMAL.has(currency) ? Math.round(total) : Math.round(total * 100),
            product_data: { name: `Opperd order ${orderId}` }
          }
        }
      ],
      metadata: { orderId, paymentId: payment.id, buyerId: buyer.id },
      success_url: `${frontendUrl()}/orders/${encodeURIComponent(orderId)}?payment=success`,
      cancel_url: `${frontendUrl()}/orders/${encodeURIComponent(orderId)}?payment=cancelled`
    });
    if (!session.url)
      throw new Error("Stripe did not return a checkout URL");
    await updatePayment(payment, { transactionId: session.id }, { gateway: "STRIPE", stripeSessionId: session.id });
    return { url: session.url, paymentId: payment.id };
  } catch (error) {
    await markPaymentStatus(payment, "FAILED", { gateway: "STRIPE" }).catch(() => {
      return;
    });
    logPaymentError("stripe checkout session create failed", error, {
      orderId,
      paymentId: payment.id
    });
    if (error instanceof AppError)
      throw error;
    throw new AppError(status13.BAD_GATEWAY, "Could not create Stripe checkout session");
  }
};
var findPaymentForStripeSession = async (session) => {
  const paymentId = session.metadata?.paymentId;
  if (paymentId) {
    const byId = await db.payment.findUnique({ where: { id: paymentId } });
    if (byId)
      return byId;
  }
  const byTransaction = await db.payment.findUnique({
    where: { transactionId: session.id }
  });
  if (byTransaction)
    return byTransaction;
  const orderId = session.metadata?.orderId || session.client_reference_id;
  if (orderId) {
    return db.payment.findFirst({
      where: { orderId, method: "STRIPE", status: "PENDING" },
      orderBy: { createdAt: "desc" }
    });
  }
  return null;
};
var handleStripeEvent = async (event) => {
  const paidEvents = new Set([
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded"
  ]);
  if (paidEvents.has(event.type)) {
    const session = event.data.object;
    if (session.payment_status !== "paid") {
      logPaymentInfo("stripe session not paid yet", {
        eventType: event.type,
        sessionId: session.id,
        paymentStatus: session.payment_status
      });
      return;
    }
    const payment = await findPaymentForStripeSession(session);
    if (!payment) {
      logPaymentError("stripe webhook: payment record not found", new Error(event.type), {
        sessionId: session.id,
        eventId: event.id
      });
      return;
    }
    const currency = (session.currency || "").toUpperCase();
    const expectedMinor = ZERO_DECIMAL.has(currency) ? Math.round(Number(payment.amount)) : Math.round(Number(payment.amount) * 100);
    if (currency && currency !== payment.currency.toUpperCase()) {
      logPaymentError("stripe webhook currency mismatch", new Error(`expected ${payment.currency}, got ${currency}`), { paymentId: payment.id, sessionId: session.id });
      return;
    }
    if (session.amount_total !== null && session.amount_total !== expectedMinor) {
      logPaymentError("stripe webhook amount mismatch", new Error(`expected ${expectedMinor}, got ${session.amount_total}`), { paymentId: payment.id, sessionId: session.id, currency });
      return;
    }
    await markPaymentPaid(payment, {
      gateway: "STRIPE",
      stripeEventId: event.id,
      stripeSessionId: session.id,
      stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id
    }, payment.transactionId ? {} : { transactionId: session.id });
    return;
  }
  if (event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired") {
    const session = event.data.object;
    const payment = await findPaymentForStripeSession(session);
    if (payment) {
      await markPaymentStatus(payment, event.type === "checkout.session.expired" ? "CANCELLED" : "FAILED", { gateway: "STRIPE", stripeEventId: event.id, stripeSessionId: session.id });
    }
    return;
  }
  if (event.type === "payment_intent.payment_failed") {
    const intent = event.data.object;
    const paymentId = intent.metadata?.paymentId;
    const payment = paymentId ? await db.payment.findUnique({ where: { id: paymentId } }) : null;
    if (payment) {
      await markPaymentStatus(payment, "FAILED", {
        gateway: "STRIPE",
        stripeEventId: event.id,
        stripePaymentIntentId: intent.id
      });
    }
    return;
  }
  if (event.type === "charge.refunded") {
    const charge = event.data.object;
    const intentId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
    const payment = intentId ? await db.payment.findFirst({
      where: { method: "STRIPE", status: "COMPLETED" },
      orderBy: { createdAt: "desc" }
    }) : null;
    if (payment && payment.gatewayResponse?.stripePaymentIntentId === intentId) {
      await updatePayment(payment, { status: "REFUNDED", refundedAt: new Date }, { gateway: "STRIPE", stripeEventId: event.id, refundedVia: "webhook" });
      await notifyPayment(payment, "REFUNDED");
    } else {
      logPaymentInfo("stripe charge.refunded: matching payment not found", {
        eventId: event.id
      });
    }
    return;
  }
  logPaymentInfo("stripe webhook event ignored", { eventType: event.type });
};
var bkashTokenCache = null;
var bkashGrantToken = async () => {
  if (bkashTokenCache && bkashTokenCache.expiresAt > Date.now()) {
    return bkashTokenCache.token;
  }
  const config = getBkashConfig();
  const response = await fetch(`${config.baseUrl}/tokenized/checkout/token/grant`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      username: config.username,
      password: config.password
    },
    body: JSON.stringify({ app_key: config.appKey, app_secret: config.appSecret })
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.id_token) {
    throw new AppError(status13.BAD_GATEWAY, `bKash token grant failed: ${data?.statusMessage || `HTTP ${response.status}`}`);
  }
  bkashTokenCache = { token: data.id_token, expiresAt: Date.now() + 50 * 60 * 1000 };
  return data.id_token;
};
var bkashPost = async (path, body) => {
  const config = getBkashConfig();
  const token = await bkashGrantToken();
  const response = await fetch(`${config.baseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: token,
      "X-APP-Key": config.appKey
    },
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => null);
  if (!data) {
    throw new AppError(status13.BAD_GATEWAY, `bKash request failed: HTTP ${response.status}`);
  }
  return data;
};
var createBkashPayment = async (orderId, buyer) => {
  getBkashConfig();
  const { order, total, currency } = await getPayableOrder(orderId, buyer.id, "BKASH", buyer.countryCode);
  if (total < 1) {
    throw new AppError(status13.BAD_REQUEST, "bKash payment amount is too small");
  }
  const invoiceNumber = `OPP${Date.now()}${randomBytes(3).toString("hex").toUpperCase()}`;
  const payment = await createPendingPayment({
    orderId,
    buyerId: buyer.id,
    amount: total,
    currency: "BDT",
    method: "BKASH",
    transactionId: invoiceNumber
  });
  try {
    const data = await bkashPost("/tokenized/checkout/create", {
      mode: "0011",
      payerReference: order.shippingPhone || buyer.id,
      callbackURL: `${backendUrl()}/api/v1/payments/bkash/callback`,
      amount: total.toFixed(2),
      currency: "BDT",
      intent: "sale",
      merchantInvoiceNumber: invoiceNumber
    });
    if (data.statusCode !== "0000" || !data.bkashURL || !data.paymentID) {
      throw new Error(`bKash create failed: ${data.statusMessage || data.statusCode}`);
    }
    await updatePayment(payment, {}, {
      gateway: "BKASH",
      bkashPaymentID: data.paymentID,
      merchantInvoiceNumber: invoiceNumber
    });
    return { gatewayUrl: data.bkashURL, paymentId: payment.id };
  } catch (error) {
    await markPaymentStatus(payment, "FAILED", { gateway: "BKASH" }).catch(() => {
      return;
    });
    logPaymentError("bkash create failed", error, { orderId, paymentId: payment.id });
    if (error instanceof AppError && error.statusCode === status13.SERVICE_UNAVAILABLE) {
      throw error;
    }
    throw new AppError(status13.BAD_GATEWAY, "Could not create bKash payment");
  }
};
var findPaymentForBkash = async (bkashPaymentID) => {
  const found = await prisma.payment.findFirst({
    where: {
      method: "BKASH",
      gatewayResponse: { path: ["bkashPaymentID"], equals: bkashPaymentID }
    },
    orderBy: { createdAt: "desc" }
  });
  return found;
};
var handleBkashCallback = async (bkashPaymentID, callbackStatus) => {
  getBkashConfig();
  const payment = await findPaymentForBkash(bkashPaymentID);
  if (!payment) {
    logPaymentError("bkash callback: payment record not found", new Error(callbackStatus), {
      bkashPaymentID
    });
    return { paid: false };
  }
  const orderId = payment.orderId || undefined;
  if (callbackStatus === "cancel") {
    await markPaymentStatus(payment, "CANCELLED", { gateway: "BKASH", bkashPaymentID });
    return { orderId, paid: false };
  }
  if (callbackStatus !== "success") {
    await markPaymentStatus(payment, "FAILED", { gateway: "BKASH", bkashPaymentID });
    return { orderId, paid: false };
  }
  const data = await bkashPost("/tokenized/checkout/execute", {
    paymentID: bkashPaymentID
  });
  const paidAmount = Number(data.amount);
  const verified = data.statusCode === "0000" && data.transactionStatus === "Completed" && Boolean(data.trxID) && Number.isFinite(paidAmount) && Math.abs(paidAmount - Number(payment.amount)) <= 0.01 && (data.currency || "BDT").toUpperCase() === "BDT";
  if (!verified) {
    logPaymentError("bkash execute verification failed", new Error(data.statusMessage || data.transactionStatus || "unknown"), { paymentId: payment.id, bkashPaymentID });
    await markPaymentStatus(payment, "FAILED", {
      gateway: "BKASH",
      bkashPaymentID,
      bkashStatusMessage: data.statusMessage
    });
    return { orderId, paid: false };
  }
  await markPaymentPaid(payment, {
    gateway: "BKASH",
    bkashPaymentID,
    bkashTrxID: data.trxID,
    merchantInvoiceNumber: data.merchantInvoiceNumber
  }, { method: "BKASH", transactionId: data.trxID });
  return { orderId, paid: true };
};
var refundOrderPayment = async (orderId, reason) => {
  const payment = await db.payment.findFirst({
    where: { orderId, status: "COMPLETED" },
    orderBy: { createdAt: "desc" }
  });
  if (!payment) {
    throw new AppError(status13.NOT_FOUND, "No completed payment found for this order");
  }
  const gateway = payment.gatewayResponse ?? {};
  const amount = Number(payment.amount);
  if (payment.method === "STRIPE") {
    const stripe = getStripe();
    let paymentIntentId = typeof gateway.stripePaymentIntentId === "string" ? gateway.stripePaymentIntentId : undefined;
    if (!paymentIntentId && typeof gateway.stripeSessionId === "string") {
      const session = await stripe.checkout.sessions.retrieve(gateway.stripeSessionId);
      paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
    }
    if (!paymentIntentId) {
      throw new AppError(status13.BAD_REQUEST, "Stripe payment intent not found for refund");
    }
    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      reason: "requested_by_customer",
      metadata: { orderId, paymentId: payment.id }
    });
    await updatePayment(payment, { status: "REFUNDED", refundedAt: new Date, refundReason: reason }, { gateway: "STRIPE", stripeRefundId: refund.id, stripeRefundStatus: refund.status });
    await notifyPayment(payment, "REFUNDED");
    return { method: "STRIPE", amount };
  }
  if (payment.method === "BKASH") {
    const bkashPaymentID = typeof gateway.bkashPaymentID === "string" ? gateway.bkashPaymentID : undefined;
    const trxID = typeof gateway.bkashTrxID === "string" ? gateway.bkashTrxID : payment.transactionId || undefined;
    if (!bkashPaymentID || !trxID) {
      throw new AppError(status13.BAD_REQUEST, "bKash payment/trx ID not found for refund");
    }
    const data = await bkashPost("/tokenized/checkout/payment/refund", {
      paymentID: bkashPaymentID,
      amount: amount.toFixed(2),
      trxID,
      sku: "opperd-order",
      reason: reason || "Order refund"
    });
    if (data.statusCode !== "0000") {
      throw new AppError(status13.BAD_GATEWAY, `bKash refund failed: ${data.statusMessage || data.statusCode}`);
    }
    await updatePayment(payment, { status: "REFUNDED", refundedAt: new Date, refundReason: reason }, { gateway: "BKASH", bkashRefundTrxID: data.refundTrxID });
    await notifyPayment(payment, "REFUNDED");
    return { method: "BKASH", amount };
  }
  throw new AppError(status13.BAD_REQUEST, `Refund is not supported for payment method ${payment.method}`);
};
var paymentService = {
  createStripeCheckout,
  handleStripeEvent,
  createBkashPayment,
  handleBkashCallback,
  refundOrderPayment
};

// src/modules/payment/payment.controller.ts
var requireOrderId = (req) => {
  const orderId = req.body?.orderId;
  if (typeof orderId !== "string" || orderId.trim() === "") {
    throw new AppError(status14.BAD_REQUEST, "orderId is required");
  }
  return orderId.trim();
};
var buyerOf = (req) => ({
  id: req.user.id,
  name: req.user.name,
  email: req.user.email,
  countryCode: typeof req.body?.buyerCountryCode === "string" ? req.body.buyerCountryCode.trim().toUpperCase() || undefined : undefined
});
var createStripeCheckout2 = catchAsync(async (req, res) => {
  getStripe();
  const orderId = requireOrderId(req);
  const { url, paymentId } = await paymentService.createStripeCheckout(orderId, buyerOf(req));
  res.status(status14.OK).json({
    success: true,
    message: "Stripe checkout session created",
    url,
    data: { url, paymentId }
  });
});
var stripeWebhook = catchAsync(async (req, res) => {
  const stripe = getStripe();
  const webhookSecret = getStripeWebhookSecret();
  const signature = req.headers["stripe-signature"];
  if (typeof signature !== "string" || signature === "") {
    throw new AppError(status14.BAD_REQUEST, "Missing stripe-signature header");
  }
  const rawBody = Buffer.isBuffer(req.body) ? req.body : JSON.stringify(req.body ?? {});
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    logPaymentError("stripe webhook signature verification failed", error);
    throw new AppError(status14.BAD_REQUEST, "Invalid Stripe webhook signature");
  }
  await paymentService.handleStripeEvent(event);
  res.status(status14.OK).json({ received: true });
});
var createBkashPayment2 = catchAsync(async (req, res) => {
  getBkashConfig();
  const orderId = requireOrderId(req);
  const { gatewayUrl, paymentId } = await paymentService.createBkashPayment(orderId, buyerOf(req));
  res.status(status14.OK).json({
    success: true,
    message: "bKash payment created",
    gatewayUrl,
    data: { gatewayUrl, paymentId }
  });
});
var redirectToOrder = (res, orderId, payment) => {
  const target = orderId ? `${frontendUrl()}/orders/${encodeURIComponent(orderId)}?payment=${payment}` : `${frontendUrl()}/orders?payment=${payment}`;
  res.redirect(status14.SEE_OTHER, target);
};
var bkashCallback = catchAsync(async (req, res) => {
  const bkashPaymentID = typeof req.query.paymentID === "string" ? req.query.paymentID : "";
  const callbackStatus = typeof req.query.status === "string" ? req.query.status.toLowerCase() : "";
  if (!bkashPaymentID) {
    redirectToOrder(res, undefined, "failed");
    return;
  }
  try {
    const { orderId, paid } = await paymentService.handleBkashCallback(bkashPaymentID, callbackStatus);
    redirectToOrder(res, orderId, paid ? "success" : callbackStatus === "cancel" ? "cancelled" : "failed");
  } catch (error) {
    logPaymentError("bkash callback failed", error, { bkashPaymentID });
    redirectToOrder(res, undefined, "failed");
  }
});
var refundOrder = catchAsync(async (req, res) => {
  const orderId = requireOrderId(req);
  const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() || undefined : undefined;
  const result = await paymentService.refundOrderPayment(orderId, reason);
  res.status(status14.OK).json({
    success: true,
    message: "Refund processed",
    data: result
  });
});
var paymentController = {
  createStripeCheckout: createStripeCheckout2,
  stripeWebhook,
  createBkashPayment: createBkashPayment2,
  bkashCallback,
  refundOrder
};

// src/modules/payment/payment.route.ts
var router4 = Router4();
var checkoutLimiter = rateLimit2({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many payment requests, please try again later"
  }
});
var callbackLimiter = rateLimit2({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests" }
});
router4.post("/stripe/checkout", checkoutLimiter, checkAuth(), paymentController.createStripeCheckout);
router4.post("/stripe/webhook", callbackLimiter, express.raw({ type: "application/json" }), paymentController.stripeWebhook);
router4.post("/bkash/create", checkoutLimiter, checkAuth(), paymentController.createBkashPayment);
router4.get("/bkash/callback", callbackLimiter, paymentController.bkashCallback);
router4.post("/refund", checkoutLimiter, checkAuth(Role10.SUPER_ADMIN), paymentController.refundOrder);
var paymentRoutes = router4;

// src/modules/media/media.route.ts
import { Router as Router5 } from "express";
import multer from "multer";
import { Role as Role11 } from "@prisma/client";

// src/modules/media/media.controller.ts
import status17 from "http-status";

// src/modules/media/media.service.ts
import status16 from "http-status";

// src/config/media.ts
import { v2 as cloudinary } from "cloudinary";
import status15 from "http-status";
cloudinary.config({
  cloud_name: envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME,
  api_key: envVars.CLOUDINARY.CLOUDINARY_API_KEY,
  api_secret: envVars.CLOUDINARY.CLOUDINARY_API_SECRET,
  secure: true
});
var isPlaceholder2 = (value) => !value || value.startsWith("your_") || value.startsWith("your-");
var isCloudinaryConfigured = () => !isPlaceholder2(envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME) && !isPlaceholder2(envVars.CLOUDINARY.CLOUDINARY_API_KEY) && !isPlaceholder2(envVars.CLOUDINARY.CLOUDINARY_API_SECRET);
var assertCloudinaryConfigured = () => {
  if (!isCloudinaryConfigured()) {
    throw new AppError(status15.INTERNAL_SERVER_ERROR, "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in server .env.");
  }
};
var buildOptimizedUrl = (secureUrl, width = 1200) => secureUrl.replace("/image/upload/", `/image/upload/f_auto,q_auto,w_${width},c_limit/`);
var uploadFileToCloudinary = async (buffer, fileName, folderName) => {
  assertCloudinaryConfigured();
  if (!buffer || !fileName) {
    throw new AppError(status15.BAD_REQUEST, "File buffer and file name are required for upload");
  }
  const extension = fileName.split(".").pop()?.toLocaleLowerCase();
  const fileNameWithoutExtension = fileName.split(".").slice(0, -1).join(".").toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9\-]/g, "");
  const uniqueName = Math.random().toString(36).substring(2) + "-" + Date.now() + "-" + fileNameWithoutExtension;
  const defaultFolder = extension === "pdf" ? "pdfs" : extension === "mp4" ? "videos" : "images";
  const safeFolder = (folderName ?? `app/${defaultFolder}`).replace(/[^a-zA-Z0-9/_-]/g, "").replace(/^\/+|\/+$/g, "");
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream({
      resource_type: "auto",
      public_id: uniqueName,
      folder: safeFolder
    }, (error, result) => {
      if (error) {
        console.error("Cloudinary upload error:", error.message);
        return reject(new AppError(status15.INTERNAL_SERVER_ERROR, "Failed to upload file to Cloudinary. Check Cloudinary credentials."));
      }
      resolve(result);
    }).end(buffer);
  });
};
var deleteFileFromCloudinary = async (url) => {
  try {
    const regex = /\/v\d+\/(.+?)(?:\.[a-zA-Z0-9]+)+$/;
    const match = url.match(regex);
    if (match && match[1]) {
      const publicId = match[1];
      const tryTypes = [
        "image",
        "video",
        "raw"
      ];
      for (const t of tryTypes) {
        try {
          await cloudinary.uploader.destroy(publicId, { resource_type: t });
        } catch {}
      }
      console.log(`File ${publicId} deleted from cloudinary`);
    }
  } catch (error) {
    console.error("Error deleting file from Cloudinary:", error);
    throw new AppError(status15.INTERNAL_SERVER_ERROR, "Failed to delete file from Cloudinary");
  }
};
var cloudinaryUpload = cloudinary;

// src/modules/media/media.service.ts
var ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif"
];
var uploadImages = async (files, folder = "opperd/products") => {
  assertCloudinaryConfigured();
  if (!files || files.length === 0) {
    throw new AppError(status16.BAD_REQUEST, "No image file provided. Send multipart form-data with field name 'files'.");
  }
  if (files.length > envVars.MEDIA_MAX_FILES) {
    throw new AppError(status16.BAD_REQUEST, `You can upload up to ${envVars.MEDIA_MAX_FILES} images at a time.`);
  }
  const maxBytes = envVars.MEDIA_MAX_FILE_SIZE_MB * 1024 * 1024;
  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      throw new AppError(status16.BAD_REQUEST, `"${file.originalname}" is not a supported image. Allowed: JPG, PNG, WEBP, GIF, AVIF.`);
    }
    if (file.size > maxBytes) {
      throw new AppError(status16.BAD_REQUEST, `"${file.originalname}" is larger than ${envVars.MEDIA_MAX_FILE_SIZE_MB}MB.`);
    }
  }
  const uploaded = [];
  try {
    const results = await Promise.allSettled(files.map((file) => uploadFileToCloudinary(file.buffer, file.originalname, folder)));
    for (const result of results) {
      if (result.status === "fulfilled") {
        const value = result.value;
        uploaded.push({
          url: value.secure_url,
          optimizedUrl: buildOptimizedUrl(value.secure_url, 1200),
          thumbnailUrl: buildOptimizedUrl(value.secure_url, 400),
          publicId: value.public_id,
          width: value.width,
          height: value.height,
          format: value.format,
          bytes: value.bytes
        });
      }
    }
    const failed = results.find((result) => result.status === "rejected");
    if (failed && failed.status === "rejected")
      throw failed.reason;
  } catch (error) {
    await Promise.allSettled(uploaded.map((image) => cloudinaryUpload.uploader.destroy(image.publicId)));
    throw error;
  }
  return { urls: uploaded.map((image) => image.url), images: uploaded };
};
var signMedia = async (payload) => {
  assertCloudinaryConfigured();
  const { publicId, transformation } = payload;
  const options = transformation ? { transformation } : undefined;
  const url = cloudinaryUpload.url(publicId, options);
  return { url };
};
var createMediaPresign = async (payload) => {
  assertCloudinaryConfigured();
  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = { timestamp };
  if (payload.folder)
    paramsToSign.folder = payload.folder;
  if (payload.publicId)
    paramsToSign.public_id = payload.publicId;
  if (payload.resourceType && payload.resourceType !== "auto")
    paramsToSign.resource_type = payload.resourceType;
  const resourceType = payload.resourceType || "auto";
  if (payload.unsigned) {
    const upload_preset = envVars.CLOUDINARY.CLOUDINARY_UPLOAD_PRESET ?? undefined;
    const uploadUrl = `https://api.cloudinary.com/v1_1/${envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
    return {
      uploadUrl,
      upload_preset,
      unsigned: true,
      folder: payload.folder,
      publicId: payload.publicId,
      resourceType: payload.resourceType
    };
  }
  const signature = cloudinaryUpload.utils.api_sign_request(paramsToSign, envVars.CLOUDINARY.CLOUDINARY_API_SECRET);
  const uploadUrl = `https://api.cloudinary.com/v1_1/${envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
  return {
    uploadUrl,
    api_key: envVars.CLOUDINARY.CLOUDINARY_API_KEY,
    timestamp,
    signature,
    folder: payload.folder,
    publicId: payload.publicId,
    resourceType: payload.resourceType,
    unsigned: false
  };
};
var deleteMediaUploads = async (payload) => {
  assertCloudinaryConfigured();
  const keys = payload.keys ?? [];
  const urls = payload.urls ?? [];
  const deleted = [];
  const failed = [];
  for (const key of keys) {
    try {
      const tryTypes = [
        "image",
        "video",
        "raw"
      ];
      let ok = false;
      for (const t of tryTypes) {
        try {
          const result = await cloudinaryUpload.uploader.destroy(key, {
            resource_type: t
          });
          if (result?.result === "ok") {
            ok = true;
            break;
          }
        } catch {}
      }
      if (ok)
        deleted.push(key);
      else
        failed.push(key);
    } catch {
      failed.push(key);
    }
  }
  for (const url of urls) {
    try {
      await deleteFileFromCloudinary(url);
      deleted.push(url);
    } catch {
      failed.push(url);
    }
  }
  return { deleted, failed };
};
var mediaService = {
  uploadImages,
  signMedia,
  createMediaPresign,
  deleteMediaUploads
};

// src/types/media.type.ts
import { z as z3 } from "zod";
var mediaSignSchema = z3.object({
  publicId: z3.string().min(1),
  transformation: z3.string().min(1).optional()
});
var mediaUploadPresignSchema = z3.object({
  folder: z3.string().min(1).optional(),
  publicId: z3.string().min(1).optional(),
  resourceType: z3.enum(["image", "video", "raw", "auto"]).optional().default("auto"),
  unsigned: z3.boolean().optional().default(false)
});
var mediaUploadDeleteSchema = z3.object({
  keys: z3.array(z3.string().min(1)).optional(),
  urls: z3.array(z3.string().min(1)).optional()
}).refine((value) => (value.keys?.length ?? 0) > 0 || (value.urls?.length ?? 0) > 0, {
  message: "keys or urls required"
});

// src/modules/media/media.controller.ts
var uploadImages2 = catchAsync(async (req, res) => {
  const filesByField = req.files ?? {};
  const files = [
    ...filesByField.files ?? [],
    ...filesByField.images ?? [],
    ...filesByField.file ?? [],
    ...filesByField.image ?? []
  ];
  const folder = typeof req.body?.folder === "string" && req.body.folder.trim() ? req.body.folder.trim() : "opperd/products";
  const result = await mediaService.uploadImages(files, folder);
  sendResponse(res, {
    status: status17.CREATED,
    success: true,
    message: "Images uploaded successfully",
    data: result
  });
});
var signMedia2 = catchAsync(async (req, res) => {
  const publicId = req.params.publicId;
  const transformation = req.query.transformation || undefined;
  const payload = mediaSignSchema.parse({
    publicId,
    transformation
  });
  const result = await mediaService.signMedia(payload);
  sendResponse(res, {
    status: status17.OK,
    success: true,
    message: "Cloudinary URL generated",
    data: result
  });
});
var createPresign = catchAsync(async (req, res) => {
  const payload = mediaUploadPresignSchema.parse(req.body);
  const result = await mediaService.createMediaPresign(payload);
  sendResponse(res, {
    status: status17.OK,
    success: true,
    message: "Presigned upload created",
    data: result
  });
});
var deleteUploads = catchAsync(async (req, res) => {
  const payload = mediaUploadDeleteSchema.parse(req.body);
  const result = await mediaService.deleteMediaUploads(payload);
  sendResponse(res, {
    status: status17.OK,
    success: true,
    message: "Uploads deleted",
    data: result
  });
});
var mediaController = {
  uploadImages: uploadImages2,
  signMedia: signMedia2,
  createPresign,
  deleteUploads
};

// src/modules/media/media.route.ts
var router5 = Router5();
var allRoles = [Role11.SUPER_ADMIN, Role11.CX_ADMIN, Role11.CUSTOMER];
var adminRoles = [Role11.SUPER_ADMIN, Role11.CX_ADMIN];
var upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: envVars.MEDIA_MAX_FILE_SIZE_MB * 1024 * 1024,
    files: envVars.MEDIA_MAX_FILES
  }
});
router5.post("/upload", checkAuth(...allRoles), uploadLimiter, upload.fields([
  { name: "files", maxCount: envVars.MEDIA_MAX_FILES },
  { name: "images", maxCount: envVars.MEDIA_MAX_FILES },
  { name: "file", maxCount: envVars.MEDIA_MAX_FILES },
  { name: "image", maxCount: 1 }
]), mediaController.uploadImages);
router5.get("/:publicId/transform", checkAuth(...allRoles), mediaController.signMedia);
router5.post("/upload/presign", checkAuth(...allRoles), uploadLimiter, mediaController.createPresign);
router5.post("/upload/delete", checkAuth(...adminRoles), mediaController.deleteUploads);
var mediaRoutes = router5;

// src/modules/order/order.route.ts
import { Router as Router6 } from "express";
import { Role as Role12 } from "@prisma/client";

// src/zod/order.validation.ts
import { z as z4 } from "zod";
import { OrderStatus as OrderStatus3, PaymentMethod as PaymentMethod3 } from "@prisma/client";
var createOrderSchema = z4.object({
  body: z4.object({
    items: z4.array(z4.object({
      productId: z4.string().min(1, "productId is required"),
      quantity: z4.number().int().min(1).max(1, "Each listing is a single unit, quantity must be 1").default(1)
    })).min(1, "At least one item is required").max(50, "Too many items in one order"),
    shippingName: z4.string().min(2).optional(),
    shippingPhone: z4.string().min(6).optional(),
    shippingAddress: z4.string().min(5).optional(),
    shippingCity: z4.string().min(2).optional(),
    shippingCountry: z4.string().optional(),
    shippingPostalCode: z4.string().optional(),
    shipping: z4.object({
      name: z4.string().min(2).optional(),
      phone: z4.string().min(6).optional(),
      address: z4.string().min(5).optional(),
      city: z4.string().min(2).optional(),
      country: z4.string().optional(),
      postalCode: z4.string().optional()
    }).optional(),
    paymentMethod: z4.nativeEnum(PaymentMethod3).optional(),
    note: z4.string().max(500).optional(),
    couponCode: z4.string().trim().min(1).max(40).optional(),
    buyerCountryCode: z4.string().trim().length(2).optional()
  }).superRefine((body, ctx) => {
    const name = body.shippingName ?? body.shipping?.name;
    const phone = body.shippingPhone ?? body.shipping?.phone;
    const address = body.shippingAddress ?? body.shipping?.address;
    const city = body.shippingCity ?? body.shipping?.city;
    if (!name)
      ctx.addIssue({ code: "custom", path: ["shippingName"], message: "Shipping name is required" });
    if (!phone)
      ctx.addIssue({ code: "custom", path: ["shippingPhone"], message: "Shipping phone is required" });
    if (!address)
      ctx.addIssue({ code: "custom", path: ["shippingAddress"], message: "Shipping address is required" });
    if (!city)
      ctx.addIssue({ code: "custom", path: ["shippingCity"], message: "Shipping city is required" });
    const ids = body.items.map((item) => item.productId);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["items"], message: "Duplicate product in order items" });
    }
  })
});
var updateOrderStatusSchema = z4.object({
  body: z4.object({
    status: z4.nativeEnum(OrderStatus3),
    trackingNumber: z4.string().min(1).max(100).optional()
  })
});
var orderValidation = {
  createOrderSchema,
  updateOrderStatusSchema
};

// src/modules/order/order.controller.ts
import status18 from "http-status";
var createOrder2 = catchAsync(async (req, res) => {
  const body = req.body;
  const payload = {
    items: body.items,
    shippingName: body.shippingName ?? body.shipping?.name,
    shippingPhone: body.shippingPhone ?? body.shipping?.phone,
    shippingAddress: body.shippingAddress ?? body.shipping?.address,
    shippingCity: body.shippingCity ?? body.shipping?.city,
    shippingCountry: body.shippingCountry ?? body.shipping?.country,
    shippingPostalCode: body.shippingPostalCode ?? body.shipping?.postalCode,
    paymentMethod: body.paymentMethod,
    note: body.note,
    couponCode: body.couponCode,
    buyerCountryCode: body.buyerCountryCode
  };
  const forwarded = req.headers["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim() || req.ip;
  const data = await orderService.createOrder(req.user.id, payload, {
    ip,
    deviceFingerprint: deviceFingerprint(req.headers["user-agent"], req.headers["accept-language"])
  });
  sendResponse(res, {
    status: status18.CREATED,
    success: true,
    message: "Order placed successfully",
    data
  });
});
var getMyOrders2 = catchAsync(async (req, res) => {
  const { data, meta } = await orderService.getMyOrders(req.user.id, req.query);
  sendResponse(res, {
    status: status18.OK,
    success: true,
    message: "My orders fetched successfully",
    data,
    meta
  });
});
var getAllOrders2 = catchAsync(async (req, res) => {
  const { data, meta } = await orderService.getAllOrders(req.query);
  sendResponse(res, {
    status: status18.OK,
    success: true,
    message: "Orders fetched successfully",
    data,
    meta
  });
});
var getOrderById2 = catchAsync(async (req, res) => {
  const data = await orderService.getOrderById(req.params.id, req.user);
  sendResponse(res, {
    status: status18.OK,
    success: true,
    message: "Order fetched successfully",
    data
  });
});
var updateOrderStatus2 = catchAsync(async (req, res) => {
  const data = await orderService.updateOrderStatus(req.params.id, req.body, req.user.role);
  sendResponse(res, {
    status: status18.OK,
    success: true,
    message: "Order status updated successfully",
    data
  });
});
var blockPhone2 = catchAsync(async (req, res) => {
  const data = await orderService.blockPhone(req.user.id, req.body.phone, req.body.reason);
  sendResponse(res, { status: status18.OK, success: true, message: "Phone number blocked", data });
});
var unblockPhone2 = catchAsync(async (req, res) => {
  const data = await orderService.unblockPhone(req.params.phone);
  sendResponse(res, { status: status18.OK, success: true, message: "Phone number unblocked", data });
});
var listBlockedPhones2 = catchAsync(async (_req, res) => {
  const data = await orderService.listBlockedPhones();
  sendResponse(res, { status: status18.OK, success: true, message: "Blocked phones fetched", data });
});
var orderController = {
  blockPhone: blockPhone2,
  unblockPhone: unblockPhone2,
  listBlockedPhones: listBlockedPhones2,
  createOrder: createOrder2,
  getMyOrders: getMyOrders2,
  getAllOrders: getAllOrders2,
  getOrderById: getOrderById2,
  updateOrderStatus: updateOrderStatus2
};

// src/modules/order/order.route.ts
var router6 = Router6();
var allRoles2 = [Role12.SUPER_ADMIN, Role12.CX_ADMIN, Role12.CUSTOMER];
var adminRoles2 = [Role12.SUPER_ADMIN, Role12.CX_ADMIN];
router6.post("/", checkAuth(...allRoles2), paymentLimiter, validateRequest(orderValidation.createOrderSchema), orderController.createOrder);
router6.get("/my", checkAuth(...allRoles2), orderController.getMyOrders);
router6.get("/blocked-phones", checkAuth(...adminRoles2), orderController.listBlockedPhones);
router6.post("/blocked-phones", checkAuth(...adminRoles2), orderController.blockPhone);
router6.delete("/blocked-phones/:phone", checkAuth(...adminRoles2), orderController.unblockPhone);
router6.get("/", checkAuth(...adminRoles2), orderController.getAllOrders);
router6.get("/:id", checkAuth(...allRoles2), orderController.getOrderById);
router6.patch("/:id/status", checkAuth(...adminRoles2), validateRequest(orderValidation.updateOrderStatusSchema), orderController.updateOrderStatus);
var orderRoutes = router6;

// src/modules/dashboard/dashboard.route.ts
import { Router as Router7 } from "express";
import { Role as Role15 } from "@prisma/client";

// src/zod/dashboard.validation.ts
import { z as z5 } from "zod";
import { ProductStatus as ProductStatus5, Role as Role13 } from "@prisma/client";
var approveProductSchema = z5.object({
  body: z5.object({
    status: z5.enum([ProductStatus5.ACTIVE, ProductStatus5.BANNED]).optional()
  }).optional().default({})
});
var updateUserRoleSchema = z5.object({
  body: z5.object({
    role: z5.enum([Role13.SUPER_ADMIN, Role13.CX_ADMIN, Role13.CUSTOMER])
  })
});
var dashboardValidation = {
  approveProductSchema,
  updateUserRoleSchema
};

// src/modules/dashboard/dashboard.controller.ts
import status20 from "http-status";

// src/modules/dashboard/dashboard.service.ts
init_prisma();
import status19 from "http-status";
import {
  OrderStatus as OrderStatus4,
  PaymentStatus as PaymentStatus2,
  ProductStatus as ProductStatus6,
  Role as Role14,
  SellerEarningStatus as SellerEarningStatus3
} from "@prisma/client";
var decimalToNumber = (value) => value ? Number(value) : 0;
var getCustomerDashboard = async (userId, query = {}) => {
  const { limit } = getPagination(query, 10);
  const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
  const cacheKey = `customer-dashboard:${userId}:${limit}:v${version}`;
  const cached = await cacheGet(cacheKey);
  if (cached)
    return cached;
  const [
    productCounts,
    totalOrders,
    totalSales,
    earningByStatus,
    recentProducts,
    profile,
    recentOrders,
    recentSales,
    recentEarnings
  ] = await Promise.all([
    prisma.product.groupBy({
      by: ["status"],
      where: { sellerId: userId, isDeleted: false },
      _count: { _all: true }
    }),
    prisma.order.count({ where: { buyerId: userId } }),
    prisma.orderItem.count({
      where: {
        sellerId: userId,
        order: { status: { not: OrderStatus4.CANCELLED } }
      }
    }),
    prisma.sellerEarning.groupBy({
      by: ["status"],
      where: { sellerId: userId },
      _sum: { grossAmount: true, commissionAmount: true, sellerAmount: true }
    }),
    prisma.product.findMany({
      where: { sellerId: userId, isDeleted: false },
      select: {
        id: true,
        productTitle: true,
        price: true,
        thumbnail: true,
        images: true,
        status: true,
        createdAt: true,
        sellerId: true,
        description: true,
        location: true,
        productCondition: true,
        currency: true,
        quantity: true,
        likeCount: true
      },
      orderBy: { createdAt: "desc" },
      take: limit
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        username: true,
        bio: true,
        image: true,
        email: true,
        role: true,
        createdAt: true,
        city: true,
        countryName: true
      }
    }),
    prisma.order.findMany({
      where: { buyerId: userId },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, productTitle: true, thumbnail: true, images: true }
            }
          }
        }
      },
      orderBy: { createdAt: "desc" },
      take: limit
    }),
    prisma.orderItem.findMany({
      where: { sellerId: userId },
      include: {
        order: { select: { id: true, status: true, createdAt: true, paidAt: true } },
        product: { select: { id: true, productTitle: true, thumbnail: true, images: true } },
        earning: true
      },
      orderBy: { createdAt: "desc" },
      take: limit
    }),
    prisma.sellerEarning.findMany({
      where: { sellerId: userId },
      include: {
        orderItem: { select: { productTitle: true, productId: true } }
      },
      orderBy: { createdAt: "desc" },
      take: limit
    })
  ]);
  const countFor = (status) => productCounts.find((row) => row.status === status)?._count._all ?? 0;
  const earningFor = (status) => earningByStatus.find((row) => row.status === status);
  const earningRows = earningByStatus.filter((row) => row.status !== SellerEarningStatus3.CANCELLED);
  const sumEarning = (key) => earningRows.reduce((sum, row) => sum + decimalToNumber(row._sum[key]), 0);
  const result = {
    summary: {
      totalProducts: productCounts.reduce((sum, row) => sum + row._count._all, 0),
      activeProducts: countFor(ProductStatus6.ACTIVE),
      soldProducts: countFor(ProductStatus6.SOLD),
      outOfStockProducts: countFor(ProductStatus6.OUT_OF_STOCK),
      unavailableProducts: countFor(ProductStatus6.UNAVAILABLE),
      totalOrders,
      totalSales,
      earnings: {
        totalGross: sumEarning("grossAmount"),
        totalCommission: sumEarning("commissionAmount"),
        totalEarning: sumEarning("sellerAmount"),
        pendingEarning: decimalToNumber(earningFor(SellerEarningStatus3.PENDING)?._sum.sellerAmount),
        availableEarning: decimalToNumber(earningFor(SellerEarningStatus3.AVAILABLE)?._sum.sellerAmount)
      }
    },
    profile,
    products: recentProducts,
    orders: recentOrders,
    sales: recentSales.map((sale) => ({
      id: sale.id,
      orderId: sale.orderId,
      productId: sale.productId,
      productTitle: sale.productTitle,
      thumbnail: sale.product.thumbnail,
      quantity: sale.quantity,
      grossAmount: sale.totalPrice,
      commissionAmount: sale.earning?.commissionAmount ?? null,
      sellerAmount: sale.earning?.sellerAmount ?? null,
      earningStatus: sale.earning?.status ?? null,
      orderStatus: sale.order.status,
      createdAt: sale.createdAt
    })),
    earnings: recentEarnings
  };
  await cacheSet(cacheKey, result, 20);
  return result;
};
var getAdminDashboard = async () => {
  const cached = await cacheGet("admin-dashboard:v2");
  if (cached)
    return cached;
  const result = await buildAdminDashboard();
  await cacheSet("admin-dashboard:v2", result, 30);
  return result;
};
var buildAdminDashboard = async () => {
  const [
    totalUsers,
    productByStatus,
    soldQuantityAgg,
    ordersByStatus,
    revenueAgg,
    commissionAgg,
    recentOrders,
    recentUsers,
    pendingProducts
  ] = await Promise.all([
    prisma.user.count({ where: { isDeleted: false } }),
    prisma.product.groupBy({
      by: ["status"],
      where: { isDeleted: false },
      _count: { _all: true },
      _sum: { quantity: true }
    }),
    prisma.orderItem.aggregate({
      where: {
        order: {
          status: {
            in: [
              OrderStatus4.PAID,
              OrderStatus4.PROCESSING,
              OrderStatus4.SHIPPED,
              OrderStatus4.OUT_FOR_DELIVERY,
              OrderStatus4.DELIVERED,
              OrderStatus4.COMPLETED
            ]
          }
        }
      },
      _sum: { quantity: true }
    }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus2.COMPLETED },
      _sum: { amount: true }
    }),
    prisma.sellerEarning.aggregate({
      where: { status: { not: SellerEarningStatus3.CANCELLED } },
      _sum: { grossAmount: true, commissionAmount: true, sellerAmount: true }
    }),
    prisma.order.findMany({
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            product: {
              select: { id: true, productTitle: true, thumbnail: true, images: true }
            }
          }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 10
    }),
    prisma.user.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true
      },
      orderBy: { createdAt: "desc" },
      take: 10
    }),
    prisma.product.findMany({
      where: { isDeleted: false, status: ProductStatus6.DRAFT },
      select: {
        id: true,
        productTitle: true,
        price: true,
        thumbnail: true,
        images: true,
        status: true,
        createdAt: true,
        sellerId: true,
        description: true,
        location: true,
        productCondition: true,
        currency: true,
        quantity: true,
        likeCount: true,
        seller: { select: { id: true, name: true, email: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 10
    })
  ]);
  const productCountFor = (status) => productByStatus.find((row) => row.status === status)?._count._all ?? 0;
  const orderStatusCounts = Object.fromEntries(Object.values(OrderStatus4).map((orderStatus) => [
    orderStatus,
    ordersByStatus.find((row) => row.status === orderStatus)?._count._all ?? 0
  ]));
  return {
    summary: {
      totalUsers,
      totalProducts: productByStatus.reduce((sum, row) => sum + row._count._all, 0),
      activeProducts: productCountFor(ProductStatus6.ACTIVE),
      soldProducts: productCountFor(ProductStatus6.SOLD),
      outOfStockProducts: productCountFor(ProductStatus6.OUT_OF_STOCK),
      unavailableProducts: productCountFor(ProductStatus6.UNAVAILABLE),
      totalStockQuantity: productByStatus.reduce((sum, row) => sum + (row._sum.quantity ?? 0), 0),
      totalSoldQuantity: soldQuantityAgg._sum.quantity ?? 0,
      pendingOrders: orderStatusCounts[OrderStatus4.PENDING] ?? 0,
      totalOrders: ordersByStatus.reduce((sum, row) => sum + row._count._all, 0),
      ordersByStatus: orderStatusCounts,
      totalRevenue: decimalToNumber(revenueAgg._sum.amount),
      totalGrossSales: decimalToNumber(commissionAgg._sum.grossAmount),
      totalCommission: decimalToNumber(commissionAgg._sum.commissionAmount),
      totalSellerEarnings: decimalToNumber(commissionAgg._sum.sellerAmount)
    },
    recentOrders,
    recentUsers,
    pendingProducts
  };
};
var getAdminUsers = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query, 20);
  const where = { isDeleted: false };
  if (typeof query.role === "string" && Object.values(Role14).includes(query.role)) {
    where.role = query.role;
  }
  if (typeof query.searchTerm === "string" && query.searchTerm.trim()) {
    const term = query.searchTerm.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { email: { contains: term, mode: "insensitive" } }
    ];
  }
  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        emailVerified: true,
        image: true,
        city: true,
        countryName: true,
        createdAt: true,
        _count: { select: { products: true, orders: true } }
      },
      orderBy: { createdAt: "desc" },
      skip,
      take
    }),
    prisma.user.count({ where })
  ]);
  return { data, meta: buildPaginationMeta(total, page, limit) };
};
var getAdminProducts = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query, 20);
  const where = { isDeleted: false };
  if (typeof query.status === "string" && Object.values(ProductStatus6).includes(query.status)) {
    where.status = query.status;
  }
  if (typeof query.categoryId === "string" && query.categoryId) {
    where.categoryId = query.categoryId;
  }
  if (typeof query.searchTerm === "string" && query.searchTerm.trim()) {
    const term = query.searchTerm.trim();
    where.OR = [
      { productTitle: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } }
    ];
  }
  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        seller: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: "desc" },
      skip,
      take
    }),
    prisma.product.count({ where })
  ]);
  return { data, meta: buildPaginationMeta(total, page, limit) };
};
var approveProduct = async (id, payload = {}, actorRole) => {
  if (payload.status === ProductStatus6.BANNED && actorRole !== Role14.SUPER_ADMIN) {
    throw new AppError(status19.FORBIDDEN, "Only Super Admin can ban a product");
  }
  const targetStatus = payload.status ?? ProductStatus6.ACTIVE;
  if (targetStatus !== ProductStatus6.ACTIVE && targetStatus !== ProductStatus6.BANNED) {
    throw new AppError(status19.BAD_REQUEST, "Approve status must be ACTIVE or BANNED");
  }
  const product = await prisma.product.findFirst({
    where: { id, isDeleted: false },
    select: { id: true, status: true, quantity: true }
  });
  if (!product) {
    throw new AppError(status19.NOT_FOUND, "Product not found");
  }
  if (targetStatus === ProductStatus6.ACTIVE && (product.status === ProductStatus6.SOLD || product.status === ProductStatus6.RESERVED)) {
    throw new AppError(status19.CONFLICT, `Cannot approve a ${product.status} product`);
  }
  const updated = await prisma.product.update({
    where: { id },
    data: {
      status: targetStatus,
      ...targetStatus === ProductStatus6.ACTIVE && product.quantity <= 0 ? { quantity: 1 } : {}
    },
    include: {
      seller: { select: { id: true, name: true, email: true } },
      category: { select: { id: true, name: true } }
    }
  });
  await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
  return updated;
};
var updateUserRole = async (actorId, targetId, role) => {
  if (actorId === targetId) {
    throw new AppError(status19.FORBIDDEN, "You cannot change your own role");
  }
  const target = await prisma.user.findFirst({
    where: { id: targetId, isDeleted: false },
    select: { id: true, name: true, email: true, role: true }
  });
  if (!target) {
    throw new AppError(status19.NOT_FOUND, "User not found");
  }
  const updated = await prisma.user.update({
    where: { id: targetId },
    data: { role },
    select: { id: true, name: true, email: true, role: true, status: true }
  });
  await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
  return updated;
};
var dashboardService = {
  getCustomerDashboard,
  getAdminDashboard,
  getAdminUsers,
  getAdminProducts,
  approveProduct,
  updateUserRole
};

// src/modules/dashboard/dashboard.controller.ts
var getCustomerDashboard2 = catchAsync(async (req, res) => {
  const data = await dashboardService.getCustomerDashboard(req.user.id, req.query);
  sendResponse(res, {
    status: status20.OK,
    success: true,
    message: "Customer dashboard fetched successfully",
    data
  });
});
var getAdminDashboard2 = catchAsync(async (_req, res) => {
  const data = await dashboardService.getAdminDashboard();
  sendResponse(res, {
    status: status20.OK,
    success: true,
    message: "Admin dashboard fetched successfully",
    data
  });
});
var getAdminUsers2 = catchAsync(async (req, res) => {
  const { data, meta } = await dashboardService.getAdminUsers(req.query);
  sendResponse(res, {
    status: status20.OK,
    success: true,
    message: "Users fetched successfully",
    data,
    meta
  });
});
var getAdminProducts2 = catchAsync(async (req, res) => {
  const { data, meta } = await dashboardService.getAdminProducts(req.query);
  sendResponse(res, {
    status: status20.OK,
    success: true,
    message: "Products fetched successfully",
    data,
    meta
  });
});
var approveProduct2 = catchAsync(async (req, res) => {
  const data = await dashboardService.approveProduct(req.params.id, req.body ?? {}, req.user.role);
  sendResponse(res, {
    status: status20.OK,
    success: true,
    message: data.status === "BANNED" ? "Product banned successfully" : "Product approved successfully",
    data
  });
});
var updateUserRole2 = catchAsync(async (req, res) => {
  const data = await dashboardService.updateUserRole(req.user.id, req.params.id, req.body.role);
  sendResponse(res, {
    status: status20.OK,
    success: true,
    message: "User role updated successfully",
    data
  });
});
var dashboardController = {
  getCustomerDashboard: getCustomerDashboard2,
  getAdminDashboard: getAdminDashboard2,
  getAdminUsers: getAdminUsers2,
  getAdminProducts: getAdminProducts2,
  approveProduct: approveProduct2,
  updateUserRole: updateUserRole2
};

// src/modules/dashboard/dashboard.route.ts
var router7 = Router7();
var allRoles3 = [Role15.SUPER_ADMIN, Role15.CX_ADMIN, Role15.CUSTOMER];
var adminRoles3 = [Role15.SUPER_ADMIN, Role15.CX_ADMIN];
router7.get("/customer", checkAuth(...allRoles3), dashboardController.getCustomerDashboard);
router7.get("/admin", checkAuth(...adminRoles3), dashboardController.getAdminDashboard);
router7.get("/admin/users", checkAuth(...adminRoles3), dashboardController.getAdminUsers);
router7.get("/admin/products", checkAuth(...adminRoles3), dashboardController.getAdminProducts);
router7.patch("/admin/users/:id/role", checkAuth(Role15.SUPER_ADMIN), validateRequest(dashboardValidation.updateUserRoleSchema), dashboardController.updateUserRole);
router7.patch("/admin/products/:id/approve", checkAuth(...adminRoles3), validateRequest(dashboardValidation.approveProductSchema), dashboardController.approveProduct);
var dashboardRoutes = router7;

// src/modules/coupon/coupon.route.ts
import { Router as Router8 } from "express";
import { Role as Role16 } from "@prisma/client";

// src/zod/coupon.validation.ts
import { z as z6 } from "zod";
import { CouponType as CouponType2, FestivalTheme as FestivalTheme2 } from "@prisma/client";
var couponFields = {
  code: z6.string().trim().min(3, "Coupon code must be at least 3 characters").max(40).regex(/^[A-Za-z0-9_-]+$/, "Code can only contain letters, numbers, - and _"),
  type: z6.nativeEnum(CouponType2),
  value: z6.number().positive("Value must be greater than 0"),
  minOrder: z6.number().min(0).optional(),
  expiresAt: z6.string().datetime().nullable().optional(),
  usageLimit: z6.number().int().positive().nullable().optional(),
  isActive: z6.boolean().optional()
};
var checkPercent = (body, ctx) => {
  if (body.type === CouponType2.PERCENT && body.value !== undefined && body.value > 100) {
    ctx.addIssue({ code: "custom", path: ["value"], message: "Percent value cannot exceed 100" });
  }
};
var createCouponSchema = z6.object({
  body: z6.object(couponFields).superRefine(checkPercent)
});
var updateCouponSchema = z6.object({
  body: z6.object({
    type: couponFields.type.optional(),
    value: couponFields.value.optional(),
    minOrder: couponFields.minOrder,
    expiresAt: couponFields.expiresAt,
    usageLimit: couponFields.usageLimit,
    isActive: couponFields.isActive
  }).superRefine(checkPercent)
});
var validateCouponSchema = z6.object({
  body: z6.object({
    code: z6.string().trim().min(1, "Coupon code is required"),
    subtotal: z6.number().min(0, "Subtotal cannot be negative")
  })
});
var updateThemeSchema = z6.object({
  body: z6.object({
    festivalTheme: z6.nativeEnum(FestivalTheme2),
    bannerText: z6.string().trim().max(200).nullable().optional()
  })
});
var couponValidation = {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
  updateThemeSchema
};

// src/modules/coupon/coupon.controller.ts
import status21 from "http-status";
var validateCoupon2 = catchAsync(async (req, res) => {
  const data = await couponService.validateCoupon(req.body.code, req.body.subtotal);
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Coupon applied successfully",
    data
  });
});
var listCoupons2 = catchAsync(async (_req, res) => {
  const data = await couponService.listCoupons();
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Coupons fetched successfully",
    data
  });
});
var createCoupon2 = catchAsync(async (req, res) => {
  const data = await couponService.createCoupon(req.body);
  sendResponse(res, {
    status: status21.CREATED,
    success: true,
    message: "Coupon created successfully",
    data
  });
});
var updateCoupon2 = catchAsync(async (req, res) => {
  const data = await couponService.updateCoupon(req.params.id, req.body);
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Coupon updated successfully",
    data
  });
});
var deleteCoupon2 = catchAsync(async (req, res) => {
  const data = await couponService.deleteCoupon(req.params.id);
  sendResponse(res, {
    status: status21.OK,
    success: true,
    message: "Coupon deleted successfully",
    data
  });
});
var couponController = {
  validateCoupon: validateCoupon2,
  listCoupons: listCoupons2,
  createCoupon: createCoupon2,
  updateCoupon: updateCoupon2,
  deleteCoupon: deleteCoupon2
};

// src/modules/coupon/coupon.route.ts
var router8 = Router8();
var allRoles4 = [Role16.SUPER_ADMIN, Role16.CX_ADMIN, Role16.CUSTOMER];
var adminRoles4 = [Role16.SUPER_ADMIN, Role16.CX_ADMIN];
var superAdminOnly = [Role16.SUPER_ADMIN];
router8.post("/validate", checkAuth(...allRoles4), validateRequest(couponValidation.validateCouponSchema), couponController.validateCoupon);
router8.get("/", checkAuth(...adminRoles4), couponController.listCoupons);
router8.post("/", checkAuth(...superAdminOnly), validateRequest(couponValidation.createCouponSchema), couponController.createCoupon);
router8.patch("/:id", checkAuth(...superAdminOnly), validateRequest(couponValidation.updateCouponSchema), couponController.updateCoupon);
router8.delete("/:id", checkAuth(...superAdminOnly), couponController.deleteCoupon);
var couponRoutes = router8;

// src/modules/site-setting/site-setting.route.ts
import { Router as Router9 } from "express";
import { Role as Role17 } from "@prisma/client";

// src/zod/site-setting.validation.ts
import { z as z7 } from "zod";
import { FestivalTheme as FestivalTheme3 } from "@prisma/client";
var updateSiteSettingsSchema = z7.object({
  body: z7.object({
    siteName: z7.string().trim().min(1, "Site name cannot be empty").max(100, "Site name must be at most 100 characters").optional(),
    contactEmail: z7.string().trim().email("Enter a valid contact email").max(254).nullable().optional(),
    contactPhone: z7.string().trim().regex(/^[+()\-.\s\d]{6,20}$/, "Enter a valid contact phone number").nullable().optional(),
    commissionPercent: z7.number().min(0, "Commission percent cannot be negative").max(100, "Commission percent cannot exceed 100").nullable().optional(),
    deliveryCharge: z7.number().min(0, "Delivery charge cannot be negative").max(1e6, "Delivery charge is too large").optional(),
    festivalTheme: z7.nativeEnum(FestivalTheme3).optional(),
    bannerText: z7.string().trim().max(200).nullable().optional()
  })
});
var siteSettingValidation = {
  updateSiteSettingsSchema
};

// src/modules/site-setting/site-setting.controller.ts
import status22 from "http-status";
var getTheme2 = catchAsync(async (_req, res) => {
  const data = await siteSettingService.getTheme();
  sendResponse(res, {
    status: status22.OK,
    success: true,
    message: "Site theme fetched successfully",
    data
  });
});
var updateTheme2 = catchAsync(async (req, res) => {
  const data = await siteSettingService.updateTheme(req.body);
  sendResponse(res, {
    status: status22.OK,
    success: true,
    message: "Site theme updated successfully",
    data
  });
});
var getSiteSettings2 = catchAsync(async (_req, res) => {
  const data = await siteSettingService.getSiteSettings();
  sendResponse(res, {
    status: status22.OK,
    success: true,
    message: "Site settings fetched successfully",
    data
  });
});
var updateSiteSettings2 = catchAsync(async (req, res) => {
  const data = await siteSettingService.updateSiteSettings(req.body);
  sendResponse(res, {
    status: status22.OK,
    success: true,
    message: "Site settings updated successfully",
    data
  });
});
var siteSettingController = {
  getTheme: getTheme2,
  updateTheme: updateTheme2,
  getSiteSettings: getSiteSettings2,
  updateSiteSettings: updateSiteSettings2
};

// src/modules/site-setting/site-setting.route.ts
var router9 = Router9();
var adminRoles5 = [Role17.SUPER_ADMIN];
router9.get("/", siteSettingController.getSiteSettings);
router9.put("/", checkAuth(...adminRoles5), validateRequest(siteSettingValidation.updateSiteSettingsSchema), siteSettingController.updateSiteSettings);
router9.get("/theme", siteSettingController.getTheme);
router9.put("/theme", checkAuth(...adminRoles5), validateRequest(couponValidation.updateThemeSchema), siteSettingController.updateTheme);
var siteSettingRoutes = router9;

// src/modules/account/account.route.ts
import { Router as Router10 } from "express";
import { Role as Role19 } from "@prisma/client";

// src/zod/account.validation.ts
import { z as z8 } from "zod";
import { Appearance, ProfileVisibility } from "@prisma/client";
var usernameField = z8.string().trim().min(3, "Username must be at least 3 characters").max(30, "Username must be at most 30 characters").regex(/^[A-Za-z0-9._]+$/, "Username can only contain letters, numbers, dots and underscores");
var phoneField = z8.string().trim().regex(/^[+()\-.\s\d]{6,20}$/, "Enter a valid phone number");
var clearableText = (max) => z8.string().trim().max(max).nullable().optional();
var updateProfileSchema = z8.object({
  body: z8.object({
    name: z8.string().trim().min(1, "Name cannot be empty").max(100, "Name must be at most 100 characters").optional(),
    username: usernameField.nullable().optional(),
    bio: z8.string().trim().max(160, "Bio must be at most 160 characters").nullable().optional(),
    image: clearableText(2048),
    phone: phoneField.nullable().optional(),
    countryName: clearableText(100),
    state: clearableText(100),
    city: clearableText(100),
    address: clearableText(300),
    postalCode: clearableText(20)
  })
});
var updatePreferencesSchema = z8.object({
  body: z8.object({
    notifyEmail: z8.boolean().optional(),
    notifyOrderUpdates: z8.boolean().optional(),
    notifyPromotions: z8.boolean().optional(),
    notifyMessages: z8.boolean().optional(),
    profileVisibility: z8.nativeEnum(ProfileVisibility).optional(),
    showEmail: z8.boolean().optional(),
    showPhone: z8.boolean().optional(),
    appearance: z8.nativeEnum(Appearance).optional(),
    language: z8.string().trim().min(2, "Language code is too short").max(10, "Language code is too long").regex(/^[A-Za-z-]+$/, "Enter a valid language code").optional()
  })
});
var changePasswordSchema = z8.object({
  body: z8.object({
    currentPassword: z8.string().min(1, "Current password is required"),
    newPassword: z8.string().min(8, "New password must be at least 8 characters").max(128, "New password must be at most 128 characters")
  })
});
var deactivateSchema = z8.object({
  body: z8.object({
    password: z8.string().min(1).optional()
  }).optional().default({})
});
var deleteAccountSchema = z8.object({
  body: z8.object({
    password: z8.string().min(1).optional(),
    confirm: z8.literal("DELETE", {
      message: "Type DELETE to confirm account deletion"
    })
  })
});
var publicProfileSchema = z8.object({
  params: z8.object({
    username: usernameField
  })
});
var accountValidation = {
  updateProfileSchema,
  updatePreferencesSchema,
  changePasswordSchema,
  deactivateSchema,
  deleteAccountSchema,
  publicProfileSchema
};

// src/modules/account/account.controller.ts
import status24 from "http-status";

// src/modules/account/account.service.ts
init_prisma();
import status23 from "http-status";
import {
  Prisma as Prisma7,
  ProductStatus as ProductStatus7,
  ProfileVisibility as ProfileVisibility2,
  Role as Role18,
  UserStatus as UserStatus4
} from "@prisma/client";
import { hashPassword, verifyPassword } from "better-auth/crypto";
var serializeSettings = (user) => ({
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
  deactivatedAt: user.deactivatedAt
});
var getActiveUser = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.isDeleted || user.status === UserStatus4.DELETED) {
    throw new AppError(status23.NOT_FOUND, "User not found");
  }
  if (user.status === UserStatus4.BLOCKED) {
    throw new AppError(status23.FORBIDDEN, "User is blocked");
  }
  if (user.deactivatedAt) {
    throw new AppError(status23.FORBIDDEN, "Account is deactivated. Log in again to reactivate it.");
  }
  return user;
};
var getSettings = async (userId) => serializeSettings(await getActiveUser(userId));
var clearable = (value) => value === undefined ? undefined : value?.trim() ? value.trim() : null;
var updateProfile3 = async (userId, payload) => {
  const user = await getActiveUser(userId);
  const data = {};
  if (payload.name !== undefined)
    data.name = payload.name.trim();
  if (payload.bio !== undefined)
    data.bio = clearable(payload.bio);
  if (payload.image !== undefined)
    data.image = clearable(payload.image);
  if (payload.phone !== undefined)
    data.phone = clearable(payload.phone);
  if (payload.countryName !== undefined)
    data.countryName = clearable(payload.countryName);
  if (payload.state !== undefined)
    data.state = clearable(payload.state);
  if (payload.city !== undefined)
    data.city = clearable(payload.city);
  if (payload.address !== undefined)
    data.address = clearable(payload.address);
  if (payload.postalCode !== undefined)
    data.postalCode = clearable(payload.postalCode);
  if (payload.username !== undefined) {
    if (payload.username === null || !payload.username.trim()) {
      data.username = null;
    } else {
      const username = payload.username.trim().toLowerCase();
      if (username !== user.username) {
        const taken = await prisma.user.findUnique({
          where: { username },
          select: { id: true }
        });
        if (taken && taken.id !== userId) {
          throw new AppError(status23.CONFLICT, "This username is already taken. Please choose another one.");
        }
      }
      data.username = username;
    }
  }
  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data
    });
    return serializeSettings(updated);
  } catch (error) {
    if (error instanceof Prisma7.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError(status23.CONFLICT, "This username is already taken. Please choose another one.");
    }
    throw error;
  }
};
var updatePreferences = async (userId, payload) => {
  await getActiveUser(userId);
  const data = {};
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
  if (payload.showEmail !== undefined)
    data.showEmail = payload.showEmail;
  if (payload.showPhone !== undefined)
    data.showPhone = payload.showPhone;
  if (payload.appearance !== undefined)
    data.appearance = payload.appearance;
  if (payload.language !== undefined)
    data.language = payload.language.trim().toLowerCase();
  const updated = await prisma.user.update({ where: { id: userId }, data });
  return serializeSettings(updated);
};
var getCredentialAccount = (userId) => prisma.account.findFirst({
  where: { userId, providerId: "credential", password: { not: null } }
});
var verifyCurrentPassword = async (userId, password, action) => {
  const account = await getCredentialAccount(userId);
  if (!account?.password)
    return null;
  if (!password) {
    throw new AppError(status23.BAD_REQUEST, `Password is required to ${action}`);
  }
  let matches = false;
  try {
    matches = await verifyPassword({ hash: account.password, password });
  } catch {
    matches = false;
  }
  if (!matches) {
    throw new AppError(status23.UNAUTHORIZED, "Current password is incorrect");
  }
  return account;
};
var changePassword3 = async (userId, payload, currentSessionToken) => {
  await getActiveUser(userId);
  const account = await getCredentialAccount(userId);
  if (!account?.password) {
    throw new AppError(status23.BAD_REQUEST, "This account uses Google sign-in and has no password to change.");
  }
  if (payload.newPassword === payload.currentPassword) {
    throw new AppError(status23.BAD_REQUEST, "New password must be different from the current password");
  }
  await verifyCurrentPassword(userId, payload.currentPassword, "change your password");
  const hashed = await hashPassword(payload.newPassword);
  const [, updatedUser] = await prisma.$transaction([
    prisma.account.update({
      where: { id: account.id },
      data: { password: hashed }
    }),
    prisma.user.update({
      where: { id: userId },
      data: {
        needPasswordChange: false,
        tokenVersion: { increment: 1 }
      }
    }),
    prisma.session.deleteMany({
      where: {
        userId,
        ...currentSessionToken ? { token: { not: currentSessionToken } } : {}
      }
    })
  ]);
  return { user: updatedUser };
};
var logoutAll = async (userId) => {
  await getActiveUser(userId);
  await prisma.$transaction([
    prisma.session.deleteMany({ where: { userId } }),
    prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } }
    })
  ]);
  return { loggedOutAll: true };
};
var deactivateAccount = async (userId, payload) => {
  const user = await getActiveUser(userId);
  if (user.role === Role18.SUPER_ADMIN) {
    throw new AppError(status23.BAD_REQUEST, "Super admin account cannot be deactivated");
  }
  await verifyCurrentPassword(userId, payload.password, "deactivate your account");
  const deactivatedAt = new Date;
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { deactivatedAt, tokenVersion: { increment: 1 } }
    }),
    prisma.session.deleteMany({ where: { userId } })
  ]);
  return { deactivated: true, deactivatedAt };
};
var deleteAccount = async (userId, payload) => {
  const user = await getActiveUser(userId);
  if (user.role === Role18.SUPER_ADMIN) {
    throw new AppError(status23.BAD_REQUEST, "Super admin account cannot be deleted");
  }
  await verifyCurrentPassword(userId, payload.password, "delete your account");
  const deletedAt = new Date;
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        isDeleted: true,
        status: UserStatus4.DELETED,
        deletedAt,
        tokenVersion: { increment: 1 }
      }
    }),
    prisma.product.updateMany({
      where: { sellerId: userId, status: ProductStatus7.ACTIVE },
      data: { status: ProductStatus7.DRAFT }
    }),
    prisma.session.deleteMany({ where: { userId } })
  ]);
  return { deleted: true, deletedAt };
};
var getPublicProfile = async (rawUsername) => {
  const username = rawUsername.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || user.isDeleted || user.status === UserStatus4.DELETED || user.deactivatedAt) {
    throw new AppError(status23.NOT_FOUND, "Profile not found");
  }
  if (user.profileVisibility === ProfileVisibility2.PRIVATE) {
    return {
      username: user.username,
      name: user.name,
      image: user.image,
      isPrivate: true
    };
  }
  const activeProductCount = await prisma.product.count({
    where: {
      sellerId: user.id,
      status: ProductStatus7.ACTIVE,
      isDeleted: false
    }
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
    ...user.showEmail ? { email: user.email } : {},
    ...user.showPhone && user.phone ? { phone: user.phone } : {}
  };
};
var accountService = {
  getSettings,
  updateProfile: updateProfile3,
  updatePreferences,
  changePassword: changePassword3,
  logoutAll,
  deactivateAccount,
  deleteAccount,
  getPublicProfile
};

// src/modules/account/account.controller.ts
var clearAuthCookies = (res) => {
  const options = {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/"
  };
  cookieUtils.clearCookie(res, "accessToken", options);
  cookieUtils.clearCookie(res, "refreshToken", options);
  cookieUtils.clearCookie(res, "better-auth.session_token", options);
};
var getSettings2 = catchAsync(async (req, res) => {
  const data = await accountService.getSettings(req.user.id);
  sendResponse(res, {
    status: status24.OK,
    success: true,
    message: "Account settings fetched successfully",
    data
  });
});
var updateProfile4 = catchAsync(async (req, res) => {
  const data = await accountService.updateProfile(req.user.id, req.body);
  sendResponse(res, {
    status: status24.OK,
    success: true,
    message: "Profile updated successfully",
    data
  });
});
var updatePreferences2 = catchAsync(async (req, res) => {
  const data = await accountService.updatePreferences(req.user.id, req.body);
  sendResponse(res, {
    status: status24.OK,
    success: true,
    message: "Preferences updated successfully",
    data
  });
});
var changePassword4 = catchAsync(async (req, res) => {
  const currentSessionToken = req.cookies?.["better-auth.session_token"];
  const { user } = await accountService.changePassword(req.user.id, req.body, currentSessionToken);
  const payload = buildTokenPayload(user);
  tokenUtils.setAccessTokenCookie(res, tokenUtils.getAccessToken(payload));
  tokenUtils.setRefreshTokenCookie(res, tokenUtils.getRefreshToken(payload));
  sendResponse(res, {
    status: status24.OK,
    success: true,
    message: "Password changed successfully. Other sessions have been logged out.",
    data: { passwordChanged: true }
  });
});
var logoutAll2 = catchAsync(async (req, res) => {
  const data = await accountService.logoutAll(req.user.id);
  clearAuthCookies(res);
  sendResponse(res, {
    status: status24.OK,
    success: true,
    message: "Logged out from all devices successfully",
    data
  });
});
var deactivateAccount2 = catchAsync(async (req, res) => {
  const data = await accountService.deactivateAccount(req.user.id, req.body ?? {});
  clearAuthCookies(res);
  sendResponse(res, {
    status: status24.OK,
    success: true,
    message: "Account deactivated successfully. Log in again to reactivate it.",
    data
  });
});
var deleteAccount2 = catchAsync(async (req, res) => {
  const data = await accountService.deleteAccount(req.user.id, req.body);
  clearAuthCookies(res);
  sendResponse(res, {
    status: status24.OK,
    success: true,
    message: "Account deleted successfully",
    data
  });
});
var getPublicProfile2 = catchAsync(async (req, res) => {
  const data = await accountService.getPublicProfile(String(req.params.username));
  sendResponse(res, {
    status: status24.OK,
    success: true,
    message: "Profile fetched successfully",
    data
  });
});
var accountController = {
  getSettings: getSettings2,
  updateProfile: updateProfile4,
  updatePreferences: updatePreferences2,
  changePassword: changePassword4,
  logoutAll: logoutAll2,
  deactivateAccount: deactivateAccount2,
  deleteAccount: deleteAccount2,
  getPublicProfile: getPublicProfile2
};

// src/modules/account/account.route.ts
var router10 = Router10();
var allRoles5 = [Role19.SUPER_ADMIN, Role19.CX_ADMIN, Role19.CUSTOMER];
router10.get("/public/:username", validateRequest(accountValidation.publicProfileSchema), accountController.getPublicProfile);
router10.get("/settings", checkAuth(...allRoles5), accountController.getSettings);
router10.patch("/profile", checkAuth(...allRoles5), validateRequest(accountValidation.updateProfileSchema), accountController.updateProfile);
router10.patch("/preferences", checkAuth(...allRoles5), validateRequest(accountValidation.updatePreferencesSchema), accountController.updatePreferences);
router10.post("/change-password", authLimiter, checkAuth(...allRoles5), validateRequest(accountValidation.changePasswordSchema), accountController.changePassword);
router10.post("/logout-all", authLimiter, checkAuth(...allRoles5), accountController.logoutAll);
router10.post("/deactivate", authLimiter, checkAuth(...allRoles5), validateRequest(accountValidation.deactivateSchema), accountController.deactivateAccount);
router10.delete("/", authLimiter, checkAuth(...allRoles5), validateRequest(accountValidation.deleteAccountSchema), accountController.deleteAccount);
var accountRoutes = router10;

// src/modules/analytics/analytics.route.ts
import { Router as Router11 } from "express";
import { Role as Role20 } from "@prisma/client";

// src/zod/analytics.validation.ts
import { z as z9 } from "zod";
var trackVisitSchema = z9.object({
  body: z9.object({
    visitorId: z9.string().trim().min(8).max(64),
    path: z9.string().trim().min(1).max(300).regex(/^\//, "Path must start with /"),
    country: z9.string().trim().max(80).optional(),
    city: z9.string().trim().max(80).optional(),
    device: z9.enum(["mobile", "tablet", "desktop"]).optional()
  })
});
var analyticsValidation = {
  trackVisitSchema
};

// src/modules/analytics/analytics.controller.ts
import status25 from "http-status";

// src/modules/analytics/analytics.service.ts
init_prisma();
var trackVisit = async (input) => {
  await prisma.pageVisit.create({
    data: {
      visitorId: input.visitorId,
      path: input.path,
      country: input.country || null,
      city: input.city || null,
      device: input.device || null
    }
  });
  return { tracked: true };
};
var dayKey = (date) => date.toISOString().slice(0, 10);
var startOfUtcDay = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
var getVisitorsAnalytics = async (query = {}) => {
  const days = query.days === "7" ? 7 : 30;
  const now = new Date;
  const todayStart = startOfUtcDay(now);
  const rangeStart = new Date(todayStart.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  const [dailyRows, totalsRows, topPages, topCountries, devices] = await Promise.all([
    prisma.$queryRaw`
        SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS date,
               count(*)::int AS visits,
               count(DISTINCT "visitorId")::int AS "uniqueVisitors"
        FROM "page_visit"
        WHERE "createdAt" >= ${rangeStart}
        GROUP BY 1
        ORDER BY 1`,
    prisma.$queryRaw`
        SELECT count(*)::int AS "totalVisits",
               count(DISTINCT "visitorId")::int AS "totalUniqueVisitors",
               count(*) FILTER (WHERE "createdAt" >= ${rangeStart})::int AS "rangeVisits",
               count(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${rangeStart})::int AS "rangeUniqueVisitors",
               count(*) FILTER (WHERE "createdAt" >= ${todayStart})::int AS "todayVisits",
               count(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${todayStart})::int AS "todayUniqueVisitors"
        FROM "page_visit"`,
    prisma.$queryRaw`
        SELECT path AS name, count(*)::int AS visits
        FROM "page_visit"
        WHERE "createdAt" >= ${rangeStart}
        GROUP BY path ORDER BY visits DESC LIMIT 8`,
    prisma.$queryRaw`
        SELECT country AS name, count(*)::int AS visits
        FROM "page_visit"
        WHERE "createdAt" >= ${rangeStart} AND country IS NOT NULL
        GROUP BY country ORDER BY visits DESC LIMIT 8`,
    prisma.$queryRaw`
        SELECT device AS name, count(*)::int AS visits
        FROM "page_visit"
        WHERE "createdAt" >= ${rangeStart} AND device IS NOT NULL
        GROUP BY device ORDER BY visits DESC LIMIT 8`
  ]);
  const dailyByDate = new Map(dailyRows.map((row) => [row.date, row]));
  const daily = Array.from({ length: days }, (_, i) => {
    const date = dayKey(new Date(rangeStart.getTime() + i * 24 * 60 * 60 * 1000));
    const row = dailyByDate.get(date);
    return {
      date,
      visits: row?.visits ?? 0,
      uniqueVisitors: row?.uniqueVisitors ?? 0
    };
  });
  const totals = totalsRows[0] ?? {
    totalVisits: 0,
    totalUniqueVisitors: 0,
    rangeVisits: 0,
    rangeUniqueVisitors: 0,
    todayVisits: 0,
    todayUniqueVisitors: 0
  };
  return {
    days,
    today: {
      date: dayKey(now),
      visits: totals.todayVisits,
      uniqueVisitors: totals.todayUniqueVisitors
    },
    range: {
      visits: totals.rangeVisits,
      uniqueVisitors: totals.rangeUniqueVisitors
    },
    totalVisits: totals.totalVisits,
    totalUniqueVisitors: totals.totalUniqueVisitors,
    daily,
    topPages: topPages.map((row) => ({ path: row.name, visits: row.visits })),
    topCountries: topCountries.map((row) => ({
      country: row.name,
      visits: row.visits
    })),
    devices: devices.map((row) => ({ device: row.name, visits: row.visits }))
  };
};
var analyticsService = {
  trackVisit,
  getVisitorsAnalytics
};

// src/modules/analytics/analytics.controller.ts
var trackVisit2 = catchAsync(async (req, res) => {
  const data = await analyticsService.trackVisit(req.body);
  sendResponse(res, {
    status: status25.CREATED,
    success: true,
    message: "Visit tracked",
    data
  });
});
var getVisitors = catchAsync(async (req, res) => {
  const data = await analyticsService.getVisitorsAnalytics(req.query);
  sendResponse(res, {
    status: status25.OK,
    success: true,
    message: "Visitors analytics fetched successfully",
    data
  });
});
var analyticsController = {
  trackVisit: trackVisit2,
  getVisitors
};

// src/modules/analytics/analytics.route.ts
var router11 = Router11();
var adminRoles6 = [Role20.SUPER_ADMIN, Role20.CX_ADMIN];
router11.post("/visit", visitLimiter, validateRequest(analyticsValidation.trackVisitSchema), analyticsController.trackVisit);
router11.get("/visitors", checkAuth(...adminRoles6), analyticsController.getVisitors);
var analyticsRoutes = router11;

// src/modules/notification/notification.route.ts
import { Router as Router12 } from "express";

// src/modules/notification/notification.controller.ts
import status26 from "http-status";
var getNotifications2 = catchAsync(async (req, res) => {
  const data = await notificationService.getNotifications(req.user.id, req.query);
  sendResponse(res, {
    status: status26.OK,
    success: true,
    message: "Notifications fetched successfully",
    data
  });
});
var getUnreadCount2 = catchAsync(async (req, res) => {
  const data = await notificationService.getUnreadCount(req.user.id);
  sendResponse(res, {
    status: status26.OK,
    success: true,
    message: "Unread notification count fetched successfully",
    data
  });
});
var markRead2 = catchAsync(async (req, res) => {
  const data = await notificationService.markRead(req.user.id, req.params.id);
  sendResponse(res, {
    status: status26.OK,
    success: true,
    message: "Notification marked as read",
    data
  });
});
var markAllRead2 = catchAsync(async (req, res) => {
  const data = await notificationService.markAllRead(req.user.id);
  sendResponse(res, {
    status: status26.OK,
    success: true,
    message: "All notifications marked as read",
    data
  });
});
var notificationController = {
  getNotifications: getNotifications2,
  getUnreadCount: getUnreadCount2,
  markRead: markRead2,
  markAllRead: markAllRead2
};

// src/modules/notification/notification.route.ts
var router12 = Router12();
router12.get("/", checkAuth(), notificationController.getNotifications);
router12.get("/unread-count", checkAuth(), notificationController.getUnreadCount);
router12.patch("/read-all", checkAuth(), notificationController.markAllRead);
router12.patch("/:id/read", checkAuth(), notificationController.markRead);
var notificationRoutes = router12;

// src/modules/seller/seller.route.ts
import { Role as Role21 } from "@prisma/client";
import { Router as Router13 } from "express";

// src/modules/seller/seller.controller.ts
import status27 from "http-status";
var getMyProfile2 = catchAsync(async (req, res) => {
  const data = await sellerService.getMyProfile(req.user.id);
  sendResponse(res, {
    status: status27.OK,
    success: true,
    message: "Seller profile fetched successfully",
    data
  });
});
var createSellerProfile2 = catchAsync(async (req, res) => {
  const profile = await sellerService.createSellerProfile(req.user.id, req.body);
  sendResponse(res, {
    status: status27.CREATED,
    success: true,
    message: "Seller account created successfully",
    data: { profile }
  });
});
var updateMyProfile2 = catchAsync(async (req, res) => {
  const data = await sellerService.updateMyProfile(req.user.id, req.body);
  sendResponse(res, {
    status: status27.OK,
    success: true,
    message: "Seller profile updated successfully",
    data
  });
});
var submitKyc2 = catchAsync(async (req, res) => {
  const data = await sellerService.submitKyc(req.user.id, req.body);
  sendResponse(res, {
    status: status27.OK,
    success: true,
    message: "KYC submitted successfully",
    data
  });
});
var getDashboard2 = catchAsync(async (req, res) => {
  const data = await sellerService.getDashboard(req.user.id);
  sendResponse(res, {
    status: status27.OK,
    success: true,
    message: "Seller dashboard fetched successfully",
    data
  });
});
var createPayoutRequest2 = catchAsync(async (req, res) => {
  const data = await sellerService.createPayoutRequest(req.user.id, req.body);
  sendResponse(res, {
    status: status27.CREATED,
    success: true,
    message: "Payout request submitted successfully",
    data
  });
});
var getAdminList2 = catchAsync(async (req, res) => {
  const data = await sellerService.getAdminList();
  sendResponse(res, {
    status: status27.OK,
    success: true,
    message: "Sellers fetched successfully",
    data
  });
});
var updateSellerStatus2 = catchAsync(async (req, res) => {
  const data = await sellerService.updateSellerStatus(req.params.id, req.body);
  sendResponse(res, {
    status: status27.OK,
    success: true,
    message: "Seller status updated successfully",
    data
  });
});
var updateSellerKyc2 = catchAsync(async (req, res) => {
  const data = await sellerService.updateSellerKyc(req.params.id, req.body);
  sendResponse(res, {
    status: status27.OK,
    success: true,
    message: "Seller KYC updated successfully",
    data
  });
});
var updatePayoutRequest2 = catchAsync(async (req, res) => {
  const data = await sellerService.updatePayoutRequest(req.params.id, req.body);
  sendResponse(res, {
    status: status27.OK,
    success: true,
    message: "Payout request updated successfully",
    data
  });
});
var sellerController = {
  getMyProfile: getMyProfile2,
  createSellerProfile: createSellerProfile2,
  updateMyProfile: updateMyProfile2,
  submitKyc: submitKyc2,
  getDashboard: getDashboard2,
  createPayoutRequest: createPayoutRequest2,
  getAdminList: getAdminList2,
  updateSellerStatus: updateSellerStatus2,
  updateSellerKyc: updateSellerKyc2,
  updatePayoutRequest: updatePayoutRequest2
};

// src/modules/seller/seller.route.ts
var router13 = Router13();
router13.get("/me", checkAuth(), sellerController.getMyProfile);
router13.post("/", checkAuth(), sellerController.createSellerProfile);
router13.patch("/me", checkAuth(), sellerController.updateMyProfile);
router13.post("/kyc", checkAuth(), sellerController.submitKyc);
router13.get("/dashboard", checkAuth(), sellerController.getDashboard);
router13.post("/payout-requests", checkAuth(), sellerController.createPayoutRequest);
router13.get("/admin/list", checkAuth(Role21.SUPER_ADMIN, Role21.CX_ADMIN), sellerController.getAdminList);
router13.patch("/admin/payout-requests/:id", checkAuth(Role21.SUPER_ADMIN), sellerController.updatePayoutRequest);
router13.patch("/admin/:id/status", checkAuth(Role21.SUPER_ADMIN, Role21.CX_ADMIN), sellerController.updateSellerStatus);
router13.patch("/admin/:id/kyc", checkAuth(Role21.SUPER_ADMIN, Role21.CX_ADMIN), sellerController.updateSellerKyc);
var sellerRoutes = router13;

// src/modules/translate/translate.route.ts
import { Router as Router14 } from "express";
import { status as status28 } from "http-status";

// src/modules/translate/translate.service.ts
init_prisma();
import { createHash as createHash2 } from "crypto";
var ALLOWED = new Set([
  "en",
  "bn",
  "de",
  "fr",
  "es",
  "pt",
  "it",
  "nl",
  "da",
  "no",
  "sv",
  "fi",
  "is",
  "ga",
  "cy",
  "pl",
  "cs",
  "sk",
  "hu",
  "ro",
  "bg",
  "el",
  "hr",
  "sr",
  "bs",
  "sl",
  "sq",
  "mk",
  "lt",
  "lv",
  "et",
  "uk",
  "be",
  "ru",
  "tr",
  "ca",
  "eu",
  "gl",
  "mt",
  "lb",
  "zh",
  "ja",
  "ko",
  "ar"
]);
var GOOGLE_CODE = {
  zh: "zh-CN",
  no: "no",
  lb: "lb",
  eu: "eu",
  gl: "gl",
  mt: "mt",
  ga: "ga",
  cy: "cy"
};
var hashOf = (text) => createHash2("sha256").update(text).digest("hex");
async function googleTranslate(text, target) {
  try {
    const body = new URLSearchParams({
      client: "gtx",
      sl: "auto",
      tl: GOOGLE_CODE[target] ?? target,
      dt: "t",
      q: text
    });
    const res = await fetch("https://translate.googleapis.com/translate_a/single", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body,
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok)
      return null;
    const data = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0]))
      return null;
    const detected = typeof data[2] === "string" ? data[2] : "";
    if (detected === target)
      return text;
    const joined = data[0].map((seg) => Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : "").join("");
    return joined.trim() ? joined : null;
  } catch {
    return null;
  }
}
async function myMemoryTranslate(text, target) {
  try {
    const url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text.slice(0, 500)) + "&langpair=en|" + encodeURIComponent(target);
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok)
      return null;
    const data = await res.json();
    const out = data.responseData?.translatedText ?? "";
    if (!out.trim() || out.includes("MYMEMORY WARNING"))
      return null;
    return out;
  } catch {
    return null;
  }
}
async function translateOne(text, target) {
  return await googleTranslate(text, target) ?? await myMemoryTranslate(text, target);
}
var translateBatch = async (texts, target) => {
  if (!ALLOWED.has(target)) {
    throw new Error("Unsupported language");
  }
  const clean = texts.map((t) => t.slice(0, 5000));
  const hashes = clean.map(hashOf);
  const cached = await prisma.translationCache.findMany({
    where: { lang: target, hash: { in: [...new Set(hashes)] } },
    select: { hash: true, translated: true }
  }).catch(() => []);
  const cacheMap = new Map(cached.map((row) => [row.hash, row.translated]));
  const results = clean.map((_, i) => cacheMap.get(hashes[i]) ?? null);
  const missing = [...new Set(clean.filter((_, i) => results[i] === null))];
  let cursor = 0;
  const fresh = new Map;
  const worker = async () => {
    while (cursor < missing.length) {
      const text = missing[cursor++];
      const translated = await translateOne(text, target);
      if (translated !== null)
        fresh.set(text, translated);
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, missing.length) }, worker));
  if (fresh.size) {
    await prisma.translationCache.createMany({
      data: [...fresh.entries()].map(([text, translated]) => ({
        hash: hashOf(text),
        lang: target,
        translated
      })),
      skipDuplicates: true
    }).catch(() => {
      return;
    });
  }
  return clean.map((text, i) => results[i] ?? fresh.get(text) ?? text);
};
var translateService = { translateBatch };

// src/modules/translate/translate.route.ts
var router14 = Router14();
router14.post("/", translateLimiter, catchAsync(async (req, res) => {
  const { texts, target } = req.body ?? {};
  if (!Array.isArray(texts) || texts.length === 0 || texts.length > 60 || typeof target !== "string" || texts.some((t) => typeof t !== "string" || t.length > 5000) || texts.reduce((sum, t) => sum + t.length, 0) > 30000) {
    return sendResponse(res, {
      status: status28.BAD_REQUEST,
      success: false,
      message: "texts (max 60) and target language are required",
      data: null
    });
  }
  const translations = await translateService.translateBatch(texts, target);
  sendResponse(res, {
    status: status28.OK,
    success: true,
    message: "Translated",
    data: { translations }
  });
}));
var translateRoutes = router14;

// src/modules/support/support.route.ts
import { Router as Router15 } from "express";
import rateLimit3 from "express-rate-limit";
import { Role as Role22 } from "@prisma/client";

// src/modules/support/support.controller.ts
import status30 from "http-status";

// src/modules/support/support.service.ts
init_prisma();
import status29 from "http-status";
import { ProductStatus as ProductStatus8 } from "@prisma/client";
var AI_KEY = process.env.AI_CHAT_API_KEY;
var AI_URL = process.env.AI_CHAT_API_URL || "https://api.openai.com/v1/chat/completions";
var AI_MODEL = process.env.AI_CHAT_MODEL || "gpt-4o-mini";
var SCAM_PATTERNS = [
  { pattern: /https?:\/\/|www\./i, reason: "external link" },
  { pattern: /\b[a-z0-9-]+\.(com|net|org|xyz|top|click|site|online|info|biz|io|me|link)\b/i, reason: "external link" },
  { pattern: /(bkash|nagad|rocket)\s*(number|no|num|account).{0,20}(dao|din|send|pathao|give|share)/i, reason: "payment number request" },
  { pattern: /(send|pathao|transfer).{0,25}(money|taka|tk|bkash|nagad)/i, reason: "money request" },
  { pattern: /(otp|password|pin)\s*(dao|din|send|share|code)/i, reason: "credential request" },
  { pattern: /(telegram|whatsapp|imo)\s*(number|link|group|channel|e aso|join)/i, reason: "off-platform contact" },
  { pattern: /(free|win|won|prize|lottery|gift).{0,20}(money|taka|iphone|prize|gift card)/i, reason: "prize scam" },
  { pattern: /(crypto|bitcoin|usdt|investment).{0,25}(double|profit|earn|income|return)/i, reason: "investment scam" },
  { pattern: /\b01[3-9]\d{8}\b/, reason: "phone number" }
];
var detectScam = (message) => {
  for (const { pattern, reason } of SCAM_PATTERNS) {
    if (pattern.test(message))
      return reason;
  }
  return null;
};
var blockVisitor = async (visitorId, reason, minutes) => {
  const blockedUntil = new Date(Date.now() + minutes * 60000);
  await prisma.supportBlock.upsert({
    where: { visitorId },
    create: { visitorId, reason, blockedUntil },
    update: {
      reason,
      blockedUntil,
      offenseCount: { increment: 1 }
    }
  });
  return blockedUntil;
};
var normalize = (text) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
var wordsOf = (text) => normalize(text).split(" ").filter(Boolean);
var editDistance1 = (a, b) => {
  if (Math.abs(a.length - b.length) > 1)
    return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1)
        return false;
      if (a.length > b.length)
        i++;
      else if (b.length > a.length)
        j++;
      else {
        i++;
        j++;
      }
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
};
var wordMatches = (word, keyWord) => {
  if (word === keyWord)
    return true;
  if (/[ঀ-৿]/.test(keyWord)) {
    if (word.length < 3 || keyWord.length < 3)
      return false;
    return word.includes(keyWord) || keyWord.includes(word);
  }
  if (keyWord.length >= 4 && word.startsWith(keyWord))
    return true;
  if (word.length >= 4 && keyWord.startsWith(word))
    return true;
  if (word.length >= 4 && keyWord.length >= 4)
    return editDistance1(word, keyWord);
  return false;
};
var BANGLISH_WORDS = new Set([
  "ki",
  "kivabe",
  "ache",
  "korbo",
  "chai",
  "lagbe",
  "hobe",
  "dao",
  "amar",
  "apnar",
  "koto",
  "taka",
  "bhule",
  "parbo",
  "jabe",
  "naki",
  "kothay",
  "keno",
  "kokhon",
  "pabo",
  "dibo",
  "korle",
  "hole",
  "na",
  "nai",
  "hoy",
  "hocche",
  "parchi",
  "chaiye",
  "bolen",
  "bolun",
  "janen",
  "mane",
  "somossa",
  "bhalo",
  "ekta",
  "kono",
  "sahajjo",
  "dhonnobad",
  "bikri",
  "kinbo",
  "bechte",
  "khulbo",
  "ashe",
  "geche",
  "dorkar",
  "korun",
  "korte",
  "pathao",
  "bolun",
  "diben",
  "paben",
  "lagbe",
  "chaile"
]);
var ENGLISH_WORDS = new Set([
  "how",
  "what",
  "where",
  "when",
  "why",
  "can",
  "could",
  "please",
  "the",
  "is",
  "are",
  "do",
  "does",
  "my",
  "your",
  "i",
  "you",
  "want",
  "need",
  "buy",
  "sell",
  "order",
  "payment",
  "delivery",
  "account",
  "help",
  "thank",
  "thanks",
  "hello",
  "hi"
]);
var detectLang = (message) => {
  if (/[\u0980-\u09FF]/.test(message))
    return "bn";
  const words = wordsOf(message);
  let banglish = 0;
  let english = 0;
  for (const w of words) {
    if (BANGLISH_WORDS.has(w))
      banglish++;
    if (ENGLISH_WORDS.has(w))
      english++;
  }
  return banglish > english ? "banglish" : "en";
};
var scoreRule = (text, words, rule) => {
  let score = 0;
  for (const rawKey of rule.keys) {
    const key = normalize(rawKey);
    if (!key)
      continue;
    if (key.includes(" ")) {
      if (text.includes(key))
        score += 10 + key.length / 4;
      else {
        const keyWords = [...new Set(key.split(" "))];
        const hit = keyWords.filter((kw) => words.some((w) => wordMatches(w, kw))).length;
        if (hit === keyWords.length)
          score += 7;
        else if (hit >= 2)
          score += hit * 1.5;
      }
    } else if (words.some((w) => wordMatches(w, key))) {
      score += key.length >= 5 ? 4 : 3;
    }
  }
  return score;
};
var RULES = [
  {
    keys: ["opperd ki", "what is opperd", "opperd mane ki", "ei website ki", "website ta ki", "অপার্ড কী", "ওয়েবসাইটটা কী", "about opperd", "opperd somporke"],
    answer: {
      bn: "Opperd হলো বাংলাদেশের online marketplace (opperd.com), যেখানে নতুন (first-hand) আর second-hand দুই ধরনের product-ই কেনা-বেচা যায় — electronics, furniture, fashion, vehicles সহ অনেক কিছু। যে কেউ account খুলে কিনতে ও বেচতে পারে।",
      banglish: "Opperd holo Bangladesh-er online marketplace (opperd.com), jekhane notun (first-hand) ar second-hand dui dhoroner product-i kena-becha jay — electronics, furniture, fashion, vehicles shoho onek kichu. Je keu account khule kinte o bechte pare.",
      en: "Opperd is a Bangladeshi online marketplace (opperd.com) where you can buy and sell both new (first-hand) and second-hand products — electronics, furniture, fashion, vehicles and more. Anyone can open an account to buy or sell."
    }
  },
  {
    keys: ["kothay", "location kothay", "office kothay", "address ki", "where are you", "কোথায়", "ঠিকানা", "অফিস কোথায়", "kon desh", "bangladesh er ki"],
    answer: {
      bn: "Opperd বাংলাদেশভিত্তিক online marketplace — সবকিছু opperd.com-এই হয়, দোকানে যাওয়ার দরকার নেই। কেনা-বেচা, payment, delivery সব online-এ। Navbar থেকে location set করলে কাছের product আগে দেখাবে।",
      banglish: "Opperd Bangladesh-based online marketplace — shobkichu opperd.com-ei hoy, dokane jawar dorkar nai. Kena-becha, payment, delivery shob online-e. Navbar theke location set korle kacher product age dekhabe.",
      en: "Opperd is an online marketplace based in Bangladesh — everything happens on opperd.com, no shop visit needed. Buying, selling, payment and delivery are all online. Set your location in the navbar to see nearby products first."
    }
  },
  {
    keys: ["kara chalay", "owner ke", "malik ke", "who runs", "founder", "মালিক কে", "কারা চালায়"],
    answer: {
      bn: "Opperd চালায় বাংলাদেশের Opperd team। কোনো দরকার হলে এই chat-এই লিখুন — উত্তর না পেলে message সরাসরি admin team-এর কাছে যাবে, তাদের reply এই chat-এই আসবে।",
      banglish: "Opperd chalay Bangladesh-er Opperd team. Kono dorkar hole ei chat-ei likhun — uttor na pele message shorashori admin team-er kache jabe, tader reply ei chat-ei ashbe.",
      en: "Opperd is run by the Opperd team in Bangladesh. Write here for anything you need — if I cannot answer, your message goes straight to the admin team and their reply appears in this chat."
    }
  },
  {
    keys: ["contact", "jogajog", "phone number dao", "email dao", "helpline", "যোগাযোগ", "হেল্পলাইন", "support number"],
    answer: {
      bn: "আপনি ইতিমধ্যে Opperd support-এর সাথেই কথা বলছেন — এই chat-ই সবচেয়ে দ্রুত উপায়। সমস্যাটা বিস্তারিত লিখুন; উত্তর দিতে না পারলে admin team-এর inbox-এ যাবে, reply এই chat-এই পাবেন।",
      banglish: "Apni already Opperd support-er sathei kotha bolchen — ei chat-i shobcheye druto upay. Somossata bistarito likhun; uttor dite na parle admin team-er inbox-e jabe, reply ei chat-ei paben.",
      en: "You are already talking to Opperd support — this chat is the fastest way. Describe your problem in detail; if I cannot answer, it goes to the admin team inbox and their reply appears right here."
    }
  },
  {
    keys: ["admin", "manush er sathe", "human", "real person", "admin ke dao", "অ্যাডমিন", "মানুষের সাথে"],
    answer: {
      bn: "ঠিক আছে, আপনার message admin team-এর কাছে পাঠানো হয়েছে। তাদের reply এই chat-এই আসবে, একটু অপেক্ষা করুন। এর মধ্যে product/order/payment নিয়ে প্রশ্ন থাকলে আমাকেও জিজ্ঞেস করতে পারেন।",
      banglish: "Thik ache, apnar message admin team-er kache pathano hoyeche. Tader reply ei chat-ei ashbe, ektu opekkha korun. Er moddhe product/order/payment niye proshno thakle amakeo jiggesh korte paren.",
      en: "Done — your message has been sent to the admin team. Their reply will appear in this chat, please wait a little. Meanwhile you can also ask me about products, orders or payment."
    },
    needsAdmin: true
  },
  {
    keys: ["kivabe kinbo", "how to buy", "buy korbo", "order korbo kivabe", "কীভাবে কিনব", "কিনতে চাই", "অর্ডার করব"],
    answer: {
      bn: "কেনা সহজ: ১) পছন্দের product-এ Buy Now চাপুন (বা Add to Cart করে checkout)। ২) Account না থাকলে sign up/login করুন। ৩) Checkout-এ bKash বা Stripe দিয়ে payment করুন। Payment হলেই order confirm, Orders page-এ tracking দেখতে পাবেন।",
      banglish: "Kena shohoj: 1) Pochonder product-e Buy Now chapun (ba Add to Cart kore checkout). 2) Account na thakle sign up/login korun. 3) Checkout-e bKash ba Stripe diye payment korun. Payment holei order confirm, Orders page-e tracking dekhte paben.",
      en: "Buying is easy: 1) Tap Buy Now on the product (or Add to Cart, then checkout). 2) Sign up or login if you have no account. 3) Pay at checkout with bKash or Stripe. Once paid, the order is confirmed and you can track it on the Orders page."
    }
  },
  {
    keys: ["account chara", "guest", "login chara kinte", "without account", "অ্যাকাউন্ট ছাড়া"],
    answer: {
      bn: "Product দেখতে account লাগে না, কিন্তু কিনতে বা বেচতে account লাগবে। Sign up ফ্রি — Join page থেকে Customer বা Seller account খুলতে পারবেন, Google দিয়েও sign in করা যায়।",
      banglish: "Product dekhte account lage na, kintu kinte ba bechte account lagbe. Sign up free — Join page theke Customer ba Seller account khulte parben, Google diyeo sign in kora jay.",
      en: "You can browse products without an account, but buying or selling needs one. Sign-up is free — open a Customer or Seller account from the Join page, or sign in with Google."
    }
  },
  {
    keys: ["sell", "seller account", "shop khulbo", "product post", "bikri korbo", "bechte chai", "বিক্রি", "সেলার", "দোকান খুলব", "পণ্য বেচব"],
    answer: {
      bn: "বেচা ফ্রি: Join page-এ Seller tab বেছে Seller Account খুলুন (NID লাগবে), তারপর Sell page থেকে ছবি, দাম আর quantity দিয়ে product post করুন। Product homepage, All Products আর category সব জায়গায় দেখাবে। Trade license যোগ করলে Verified Seller badge পাবেন।",
      banglish: "Becha free: Join page-e Seller tab beche Seller Account khulun (NID lagbe), tarpor Sell page theke chobi, dam ar quantity diye product post korun. Product homepage, All Products ar category shob jaygay dekhabe. Trade license jog korle Verified Seller badge paben.",
      en: "Selling is free: choose the Seller tab on the Join page to open a Seller Account (NID required), then post your product from the Sell page with photos, price and quantity. It appears on the homepage, All Products and its category. Add a trade license to get the Verified Seller badge."
    }
  },
  {
    keys: ["verified seller", "verify hobo", "badge", "ভেরিফাইড", "ব্যাজ"],
    answer: {
      bn: "Verified Seller হতে trade license লাগবে। Account খোলার সময়ই upload করতে পারেন, অথবা পরে seller settings/dashboard থেকে যোগ করতে পারেন। শুধু NID দিলে account হবে, badge আসবে trade license যাচাইয়ের পর।",
      banglish: "Verified Seller hote trade license lagbe. Account kholar shomoy-i upload korte paren, othoba pore seller settings/dashboard theke jog korte paren. Shudhu NID dile account hobe, badge ashbe trade license jachai-er por.",
      en: "Verified Seller status needs a trade license. Upload it at sign-up or add it later from seller settings/dashboard. NID alone creates the account; the badge comes after trade license verification."
    }
  },
  {
    keys: ["nid", "trade license", "document lagbe", "kagoj", "এনআইডি", "ট্রেড লাইসেন্স", "ডকুমেন্ট"],
    answer: {
      bn: "Seller account খুলতে NID number আর NID card-এর ছবি লাগবে। Verified Seller হতে trade license number ও document লাগবে (পরে যোগ করা যায়)। এই document public না — শুধু আপনি আর admin দেখতে পারে।",
      banglish: "Seller account khulte NID number ar NID card-er chobi lagbe. Verified Seller hote trade license number o document lagbe (pore jog kora jay). Ei document public na — shudhu apni ar admin dekhte pare.",
      en: "Opening a Seller Account needs your NID number and a photo of the NID card. Verified Seller also needs a trade license number and document (can be added later). These documents are never public — only you and admin can see them."
    }
  },
  {
    keys: ["commission", "komission", "fee koto", "charge koto seller", "কমিশন"],
    answer: {
      bn: "Opperd প্রতিটা sale থেকে ছোট একটা commission রাখে, বাকি টাকা seller পায়। Exact হিসাব seller dashboard-এর Sales & Earnings-এ প্রতিটা order ধরে দেখা যায় — gross, commission আর আপনার amount আলাদা করে।",
      banglish: "Opperd protita sale theke chhoto ekta commission rakhe, baki taka seller pay. Exact hisab seller dashboard-er Sales & Earnings-e protita order dhore dekha jay — gross, commission ar apnar amount alada kore.",
      en: "Opperd keeps a small commission from each sale and the seller receives the rest. The exact split is shown per order in Sales & Earnings on the seller dashboard — gross, commission and your amount separately."
    }
  },
  {
    keys: ["payout", "taka pabo kobe", "seller taka", "earning", "withdraw", "টাকা পাব কবে", "পেআউট", "আয়"],
    answer: {
      bn: "Order complete হলে earning 'Available' হবে। তারপর seller dashboard থেকে payout request করলে admin approve করে আপনার bKash/bank-এ পাঠিয়ে দেবে। Sales & Earnings page-এ সব হিসাব দেখতে পাবেন।",
      banglish: "Order complete hole earning 'Available' hobe. Tarpor seller dashboard theke payout request korle admin approve kore apnar bKash/bank-e pathiye dibe. Sales & Earnings page-e shob hisab dekhte paben.",
      en: "Once an order is completed, your earning becomes 'Available'. Request a payout from the seller dashboard and admin will approve and send it to your bKash or bank. All figures are in Sales & Earnings."
    }
  },
  {
    keys: ["payment", "pay korbo", "bkash", "stripe", "card diye", "পেমেন্ট", "বিকাশ", "টাকা দিব", "taka dibo kivabe"],
    answer: {
      bn: "Payment দুইভাবে: bKash আর Stripe (Visa/Mastercard/Amex)। Checkout-এ দুটো option-ই সবসময় খোলা থাকে — যেটা আছে সেটা দিয়েই pay করুন। আপনার দেশের currency-তে converted amount-ই দেবেন। কখনোই chat-এ কারো personal number-এ টাকা পাঠাবেন না।",
      banglish: "Payment duibhabe: bKash ar Stripe (Visa/Mastercard/Amex). Checkout-e duto option-i shobshomoy khola thake — jeta ache seta diyei pay korun. Apnar desher currency-te converted amount-i diben. Kokhonoi chat-e karo personal number-e taka pathaben na.",
      en: "Payment is by bKash or Stripe (Visa/Mastercard/Amex). Both options are always open at checkout — pay with whichever you have. You pay the converted amount in your own currency. Never send money to a personal number from chat."
    }
  },
  {
    keys: ["cash on delivery", "cod", "cash e dibo", "hate peye taka", "ক্যাশ অন ডেলিভারি", "নগদে দিব"],
    answer: {
      bn: "দুঃখিত, Cash on Delivery এখন নেই। Payment শুধু bKash আর Stripe (card) দিয়ে checkout-এ করতে হবে। Payment ছাড়া order confirm হয় না।",
      banglish: "Dukkhito, Cash on Delivery ekhon nai. Payment shudhu bKash ar Stripe (card) diye checkout-e korte hobe. Payment chara order confirm hoy na.",
      en: "Sorry, Cash on Delivery is not available yet. Payment is only by bKash or Stripe (card) at checkout. Orders are not confirmed without payment."
    }
  },
  {
    keys: ["nagad", "rocket", "নগদে", "রকেটে"],
    answer: {
      bn: "Nagad/Rocket এখন supported না — payment শুধু bKash আর Stripe (Visa/Mastercard/Amex) দিয়ে হয়। দুটো option-ই checkout-এ সবসময় পাবেন।",
      banglish: "Nagad/Rocket ekhon supported na — payment shudhu bKash ar Stripe (Visa/Mastercard/Amex) diye hoy. Duto option-i checkout-e shobshomoy paben.",
      en: "Nagad/Rocket are not supported yet — payment is only by bKash or Stripe (Visa/Mastercard/Amex). Both options are always available at checkout."
    }
  },
  {
    keys: ["installment", "kisti", "emi", "কিস্তি"],
    answer: {
      bn: "কিস্তি/EMI এখন নেই — পুরো amount checkout-এ bKash বা Stripe দিয়ে একবারে pay করতে হবে। Coupon থাকলে checkout-এ discount পেতে পারেন।",
      banglish: "Kisti/EMI ekhon nai — puro amount checkout-e bKash ba Stripe diye ekbare pay korte hobe. Coupon thakle checkout-e discount pete paren.",
      en: "Installments/EMI are not available yet — the full amount is paid at checkout by bKash or Stripe. A coupon, if you have one, gives a discount at checkout."
    }
  },
  {
    keys: ["coupon", "discount code", "promo", "offer code", "কুপন", "ডিসকাউন্ট"],
    answer: {
      bn: "Coupon থাকলে checkout page-এ code বসিয়ে Apply করুন — discount হিসাব হয়ে total কমে যাবে। Festival offer চললে homepage-এ banner/popup-এ দেখতে পাবেন।",
      banglish: "Coupon thakle checkout page-e code bosiye Apply korun — discount hisab hoye total kome jabe. Festival offer cholle homepage-e banner/popup-e dekhte paben.",
      en: "If you have a coupon, enter the code at checkout and tap Apply — the discount is calculated and the total drops. Festival offers appear as a banner/popup on the homepage."
    }
  },
  {
    keys: ["festival", "offer ache", "eid offer", "sale kobe", "অফার", "ঈদ", "ছাড়"],
    answer: {
      bn: "Festival-এর সময় Opperd-এর theme বদলে যায় আর offer banner/popup আসে — homepage-এই দেখতে পাবেন। Coupon code থাকলে checkout-এ বসালেই discount পাবেন।",
      banglish: "Festival-er shomoy Opperd-er theme bodle jay ar offer banner/popup ashe — homepage-ei dekhte paben. Coupon code thakle checkout-e bosalei discount paben.",
      en: "During festivals Opperd switches theme and shows an offer banner/popup on the homepage. Enter a coupon code at checkout to get the discount."
    }
  },
  {
    keys: ["order track", "tracking", "order status", "amar order koi", "order kothay", "অর্ডার কোথায়", "ট্র্যাকিং", "ডেলিভারি কবে পাব"],
    answer: {
      bn: "Login করে Orders page খুলুন (opperd.com/orders)। প্রতিটা order-এ live status দেখাবে — Placed → Paid → Processing → Shipped → Out for delivery → Delivered → Completed, তারিখসহ।",
      banglish: "Login kore Orders page khulun (opperd.com/orders). Protita order-e live status dekhabe — Placed → Paid → Processing → Shipped → Out for delivery → Delivered → Completed, tarikh shoho.",
      en: "Login and open the Orders page (opperd.com/orders). Each order shows live status — Placed → Paid → Processing → Shipped → Out for delivery → Delivered → Completed, with dates."
    }
  },
  {
    keys: ["order cancel", "cancel korbo", "batil", "অর্ডার বাতিল", "ক্যানসেল"],
    answer: {
      bn: "Order cancel করতে order ID-টা এখানে লিখুন — admin check করে cancel করবে, product আবার available হয়ে যাবে। Payment হয়ে থাকলে refund original payment method-এ ফেরত যাবে।",
      banglish: "Order cancel korte order ID-ta ekhane likhun — admin check kore cancel korbe, product abar available hoye jabe. Payment hoye thakle refund original payment method-e ferot jabe.",
      en: "To cancel, write your order ID here — admin will check and cancel it, and the product becomes available again. If you already paid, the refund goes back to your original payment method."
    },
    needsAdmin: true
  },
  {
    keys: ["refund koto din", "refund time", "kobe pabo taka ferot"],
    answer: {
      bn: "Admin approve করার পর refund original payment method-এ পাঠানো হয় — bKash-এ সাধারণত দ্রুত, card-এ bank অনুযায়ী কয়েক working day লাগতে পারে। Order ID দিয়ে জিজ্ঞেস করলে admin status জানিয়ে দেবে।",
      banglish: "Admin approve korar por refund original payment method-e pathano hoy — bKash-e shadharonoto druto, card-e bank onujayi koyek working day lagte pare. Order ID diye jiggesh korle admin status janiye dibe.",
      en: "After admin approval the refund is sent to your original payment method — usually fast on bKash, a few working days on card depending on the bank. Ask with your order ID and admin will confirm the status."
    }
  },
  {
    keys: ["refund", "taka ferot", "money back", "return korbo", "ফেরত", "রিফান্ড", "টাকা ফেরত"],
    answer: {
      bn: "Product না পৌঁছালে, damaged এলে বা ভুল product এলে ৩ দিনের মধ্যে জানালে refund পাবেন। Refund admin approval-এর পর original payment method-এই (bKash/card) ফেরত যায়। Order ID-টা এখানে লিখুন, admin check করবে।",
      banglish: "Product na pouchhale, damaged ele ba bhul product ele 3 diner moddhe janale refund paben. Refund admin approval-er por original payment method-ei (bKash/card) ferot jay. Order ID-ta ekhane likhun, admin check korbe.",
      en: "If the product does not arrive, arrives damaged, or is the wrong item, tell us within 3 days for a refund. After admin approval it returns to your original payment method (bKash/card). Write your order ID here and admin will check."
    },
    needsAdmin: true
  },
  {
    keys: ["delivery", "shipping", "courier", "koto din lagbe", "delivery charge", "ডেলিভারি", "কত দিন লাগবে", "ডেলিভারি চার্জ"],
    answer: {
      bn: "Delivery-র সময় seller আর আপনার location অনুযায়ী — প্রতিটা product page-এ estimated delivery days লেখা থাকে। Delivery charge থাকলে checkout-এ total-এর সাথে পরিষ্কার দেখাবে, লুকানো charge নেই। Orders page-এ প্রতিটা ধাপ track করতে পারবেন।",
      banglish: "Delivery time seller ar apnar location onujayi — protita product page-e estimated delivery days lekha thake. Delivery charge thakle checkout-e total-er sathe porishkar dekhabe, lukano charge nai. Orders page-e protita dhap track korte parben.",
      en: "Delivery time depends on the seller and your location — each product page shows the estimated delivery days. Any delivery charge is shown clearly in the checkout total, nothing hidden. Track every step on the Orders page."
    }
  },
  {
    keys: ["international", "bidesh theke", "outside bangladesh", "delivery abroad", "বিদেশ"],
    answer: {
      bn: "Location set করলে সেই দেশের currency-তে দাম দেখাবে, payment-ও converted amount-এ হবে — bKash বা Stripe যেটা আছে। Delivery seller-এর উপর নির্ভর করে, product page-এ delivery days দেখে নিন।",
      banglish: "Location set korle sei desher currency-te dam dekhabe, payment-o converted amount-e hobe — bKash ba Stripe jeta ache. Delivery seller-er upor nirbhor kore, product page-e delivery days dekhe nin.",
      en: "Set your location and prices show in that country's currency; payment is also the converted amount, by bKash or Stripe, whichever you have. Delivery depends on the seller — check the delivery days on the product page."
    }
  },
  {
    keys: ["login problem", "login hocche na", "dhukte parchi na", "sign in problem", "লগইন হচ্ছে না", "ঢুকতে পারছি না"],
    answer: {
      bn: "Login না হলে: ১) Email spelling দেখুন। ২) Password ভুলে গেলে 'Forgot password' চাপুন। ৩) Email verify না হলে OTP দিয়ে verify করুন। ৪) Google দিয়েও sign in করা যায় — Facebook/Instagram browser-এ কাজ না করলে Chrome-এ খুলুন। কোন error দেখাচ্ছে এখানে লিখুন।",
      banglish: "Login na hole: 1) Email spelling dekhun. 2) Password bhule gele 'Forgot password' chapun. 3) Email verify na hole OTP diye verify korun. 4) Google diyeo sign in kora jay — Facebook/Instagram browser-e kaj na korle Chrome-e khulun. Kon error dekhacche ekhane likhun.",
      en: "If login fails: 1) Check the email spelling. 2) Use 'Forgot password' if you forgot it. 3) Verify your email with the OTP if unverified. 4) Google sign-in also works — open Chrome if the Facebook/Instagram browser blocks it. Write the exact error here."
    }
  },
  {
    keys: ["otp ashe na", "otp pai nai", "code ashe na", "verification code", "ওটিপি আসে না", "কোড পাইনি"],
    answer: {
      bn: "OTP না এলে spam/junk folder দেখুন, email ঠিক লিখেছেন কিনা মিলিয়ে Resend OTP চাপুন। একটু সময় দিয়ে আবার try করুন। তবু না এলে account-এর email-টা (password ছাড়া) এখানে লিখুন — OTP কখনো কারো সাথে share করবেন না।",
      banglish: "OTP na ele spam/junk folder dekhun, email thik likhechen kina miliye Resend OTP chapun. Ektu shomoy diye abar try korun. Tobu na ele account-er email-ta (password chara) ekhane likhun — OTP kokhono karo sathe share korben na.",
      en: "If the OTP does not arrive, check spam/junk, confirm the email spelling, then tap Resend OTP and wait a little. Still nothing? Write your account email here (never the password) — and never share an OTP with anyone."
    }
  },
  {
    keys: ["password bhule", "forgot password", "password reset", "পাসওয়ার্ড ভুলে", "পাসওয়ার্ড বদলাব"],
    answer: {
      bn: "Login page-এ 'Forgot password' চাপুন — email-এ OTP যাবে, সেটা দিয়ে নতুন password set করতে পারবেন। Login থাকা অবস্থায় Settings থেকেও password বদলানো যায়।",
      banglish: "Login page-e 'Forgot password' chapun — email-e OTP jabe, seta diye notun password set korte parben. Login thaka obosthay Settings thekeo password bodlano jay.",
      en: "Tap 'Forgot password' on the login page — an OTP goes to your email to set a new password. While logged in, you can also change it from Settings."
    }
  },
  {
    keys: ["google login", "google diye", "gmail diye login", "গুগল লগইন"],
    answer: {
      bn: "হ্যাঁ, login/join page-এ Google button আছে। Mobile-এ Facebook/Instagram-এর ভিতরের browser-এ Google block থাকে, তখন Chrome-এ opperd.com খুলে try করুন। Button কাজ না করলে page reload করে আবার চাপুন।",
      banglish: "Ha, login/join page-e Google button ache. Mobile-e Facebook/Instagram-er bhitorer browser-e Google block thake, tokhon Chrome-e opperd.com khule try korun. Button kaj na korle page reload kore abar chapun.",
      en: "Yes, there is a Google button on the login/join page. Google is blocked inside Facebook/Instagram in-app browsers on mobile — open opperd.com in Chrome instead. If the button does nothing, reload and tap again."
    }
  },
  {
    keys: ["account khulbo", "sign up", "register", "join korbo", "অ্যাকাউন্ট খুলব", "রেজিস্টার"],
    answer: {
      bn: "Account খোলা ফ্রি: Join page-এ Customer বা Seller tab বেছে নাম, email, password দিন। Email-এ OTP যাবে, verify করলেই account ready। Seller হতে NID লাগবে, Customer হতে কিছুই লাগে না।",
      banglish: "Account khola free: Join page-e Customer ba Seller tab beche naam, email, password din. Email-e OTP jabe, verify korlei account ready. Seller hote NID lagbe, Customer hote kichui lage na.",
      en: "Opening an account is free: on the Join page choose Customer or Seller, enter name, email and password. An OTP goes to your email; verify it and the account is ready. Sellers need an NID, customers need nothing extra."
    }
  },
  {
    keys: ["account delete", "delete account", "deactivate", "account bondho", "অ্যাকাউন্ট ডিলিট", "বন্ধ করব"],
    answer: {
      bn: "Account deactivate/delete Settings page থেকে করা যায় — login করে Settings-এ গিয়ে নিচের দিকে option পাবেন। Delete করলে profile আর product public থেকে সরে যাবে। সমস্যা হলে এখানে লিখুন।",
      banglish: "Account deactivate/delete Settings page theke kora jay — login kore Settings-e giye nicher dike option paben. Delete korle profile ar product public theke shore jabe. Somossa hole ekhane likhun.",
      en: "Deactivate/delete is in Settings — login, open Settings and scroll down for the option. Deleting removes your profile and products from public view. Write here if you get stuck."
    }
  },
  {
    keys: ["profile", "settings", "photo change", "name change", "username", "প্রোফাইল", "সেটিংস", "ছবি বদলাব"],
    answer: {
      bn: "Profile icon চাপলেই profile page — সেখান থেকে Dashboard আর Settings। Settings-এ ছবি, নাম, username, bio, phone, address, privacy, notification, language আর appearance বদলানো যায়।",
      banglish: "Profile icon chaplei profile page — sekhan theke Dashboard ar Settings. Settings-e chobi, naam, username, bio, phone, address, privacy, notification, language ar appearance bodlano jay.",
      en: "Tap the profile icon for your profile page, with Dashboard and Settings links. In Settings you can change photo, name, username, bio, phone, address, privacy, notifications, language and appearance."
    }
  },
  {
    keys: ["language", "bhasha", "bangla korbo", "english korbo", "ভাষা", "বাংলা করব"],
    answer: {
      bn: "Navbar-এর উপরে language selector আছে — বাংলা, English সহ ৪৪টা ভাষা। ভাষা বেছে নিলে page reload হয়ে পুরো website, product-এর নামসহ, সেই ভাষায় দেখাবে। Settings থেকেও বদলানো যায়।",
      banglish: "Navbar-er upore language selector ache — Bangla, English shoho 44ta bhasha. Bhasha beche nile page reload hoye puro website, product-er naam shoho, sei bhashay dekhabe. Settings thekeo bodlano jay.",
      en: "The language selector is at the top of the navbar — 44 languages including Bangla and English. Pick one and the page reloads fully in that language, product names included. You can also change it in Settings."
    }
  },
  {
    keys: ["currency", "taka te dam", "euro", "dollar", "মুদ্রা", "টাকায় দাম"],
    answer: {
      bn: "Location অনুযায়ী currency বদলায় — Bangladesh হলে ৳, Germany হলে €, USA হলে $। Navbar থেকে location বদলালেই সব দাম converted হয়ে দেখাবে, payment-ও সেই converted amount-এই হবে।",
      banglish: "Location onujayi currency bodlay — Bangladesh hole ৳, Germany hole €, USA hole $. Navbar theke location bodlalei shob dam converted hoye dekhabe, payment-o sei converted amount-ei hobe.",
      en: "Currency follows your location — ৳ for Bangladesh, € for Germany, $ for the USA. Change location in the navbar and all prices convert; payment is also charged at that converted amount."
    }
  },
  {
    keys: ["location set", "nearby", "kacher product", "pabna", "dhaka product", "লোকেশন", "কাছের"],
    answer: {
      bn: "Navbar থেকে location set করলে (Pabna, Dhaka, Berlin সহ অনেক শহর) কাছের seller-এর product আগে দেখাবে, বাকিগুলোও থাকবে। প্রথমবার দেশ auto-detect হয়, চাইলে নিজে বদলে নিতে পারেন।",
      banglish: "Navbar theke location set korle (Pabna, Dhaka, Berlin shoho onek shohor) kacher seller-er product age dekhabe, bakiguloo thakbe. Prothombar desh auto-detect hoy, chaile nije bodle nite paren.",
      en: "Set your location in the navbar (Pabna, Dhaka, Berlin and many more) and nearby sellers' products come first; the rest still show. Your country auto-detects on first visit and you can change it anytime."
    }
  },
  {
    keys: ["dark mode", "light mode", "theme change", "ডার্ক মোড", "থিম"],
    answer: {
      bn: "Navbar-এর উপরে dark/light switch আছে — চাপলেই theme বদলাবে। Settings-এ Light/Dark/System বেছে রাখাও যায়, System হলে phone-এর theme অনুযায়ী চলবে।",
      banglish: "Navbar-er upore dark/light switch ache — chaplei theme bodlabe. Settings-e Light/Dark/System beche rakhao jay, System hole phone-er theme onujayi cholbe.",
      en: "There is a dark/light switch at the top of the navbar. You can also pick Light/Dark/System in Settings — System follows your phone theme."
    }
  },
  {
    keys: ["cart", "add to cart", "checkout problem", "checkout hocche na", "কার্ট", "চেকআউট"],
    answer: {
      bn: "Add to Cart চাপলে product cart-এ যোগ হবে, cart save থাকে। Checkout-এ সমস্যা হলে login আছে কিনা দেখুন; payment fail হলে Orders page থেকে আবার payment try করা যায়। টাকা কাটা গেলে order ID এখানে লিখুন।",
      banglish: "Add to Cart chaple product cart-e jog hobe, cart save thake. Checkout-e somossa hole login ache kina dekhun; payment fail hole Orders page theke abar payment try kora jay. Taka kata gele order ID ekhane likhun.",
      en: "Add to Cart puts the product in your cart, and the cart is saved. If checkout fails, check you are logged in; a failed payment can be retried from the Orders page. If money was taken, write your order ID here."
    }
  },
  {
    keys: ["stock out", "stock nai", "available ache", "quantity", "স্টক আউট", "স্টক আছে"],
    answer: {
      bn: "Product card-এই stock দেখা যায় — 'N in stock' মানে কেনা যাবে, 'Stock out' badge থাকলে এখন কেনা যাবে না। কোন product খুঁজছেন নামটা লিখুন, real stock সহ খুঁজে দিচ্ছি।",
      banglish: "Product card-ei stock dekha jay — 'N in stock' mane kena jabe, 'Stock out' badge thakle ekhon kena jabe na. Kon product khujchen naamta likhun, real stock shoho khuje dicchi.",
      en: "Stock shows on the product card — 'N in stock' means buyable, a 'Stock out' badge means it cannot be bought right now. Write the product name and I will search with real stock."
    }
  },
  {
    keys: ["like", "review", "comment", "rating", "star", "লাইক", "রিভিউ", "কমেন্ট"],
    answer: {
      bn: "Card-এ heart চেপে like করা যায়, double tap-ও হয়। Star review আর comment product-এর View Details page-এ — login করে review দিতে পারবেন, নিজের product-এ review দেওয়া যায় না।",
      banglish: "Card-e heart chepe like kora jay, double tap-o hoy. Star review ar comment product-er View Details page-e — login kore review dite parben, nijer product-e review deya jay na.",
      en: "Like with the heart on the card, or double-tap the image. Star reviews and comments live on the product's View Details page — login to review; you cannot review your own product."
    }
  },
  {
    keys: ["wishlist", "save product", "favorite", "সেভ", "পছন্দের"],
    answer: {
      bn: "Product card-এর save icon চাপলে product save হয়ে থাকবে, পরে profile থেকে দেখতে পাবেন। Like করা product-ও profile grid-এ like count সহ দেখায়।",
      banglish: "Product card-er save icon chaple product save hoye thakbe, pore profile theke dekhte paben. Like kora product-o profile grid-e like count shoho dekhay.",
      en: "Tap the save icon on a product card to keep it for later in your profile. Liked products also show on your profile grid with their like count."
    }
  },
  {
    keys: ["category", "ki ki product", "ki pawa jay", "ক্যাটাগরি", "কী কী পাওয়া যায়"],
    answer: {
      bn: "Category: Electronics, Furniture, Vehicles, Fashion, Home, Sports, Baby & Kids আর Music। নতুন আর second-hand দুই ধরনের product-ই পাবেন। কোনটা খুঁজছেন লিখুন, খুঁজে দিচ্ছি।",
      banglish: "Category: Electronics, Furniture, Vehicles, Fashion, Home, Sports, Baby & Kids ar Music. Notun ar second-hand dui dhoroner product-i paben. Konta khujchen likhun, khuje dicchi.",
      en: "Categories: Electronics, Furniture, Vehicles, Fashion, Home, Sports, Baby & Kids and Music. Both new and second-hand products are available. Tell me what you are looking for and I will search."
    }
  },
  {
    keys: ["second hand", "used product", "new product", "purano", "সেকেন্ড হ্যান্ড", "নতুন পণ্য", "পুরানো"],
    answer: {
      bn: "Second-hand আর first-hand (নতুন) দুইটাই বিক্রি হয়। প্রতিটা product-এ condition লেখা থাকে — New, Like New, Good, Fair বা For Parts। কেনার আগে description আর ছবি ভালো করে দেখে নিন।",
      banglish: "Second-hand ar first-hand (notun) duitai bikri hoy. Protita product-e condition lekha thake — New, Like New, Good, Fair ba For Parts. Kenar age description ar chobi bhalo kore dekhe nin.",
      en: "Both second-hand and first-hand (new) products are sold. Each product shows its condition — New, Like New, Good, Fair or For Parts. Check the description and photos before buying."
    }
  },
  {
    keys: ["dam kombe", "negotiate", "bargain", "kom dam", "দাম কমবে", "দরদাম"],
    answer: {
      bn: "দাম seller-এর দেওয়া fixed price — checkout-এ সেই দামেই payment হয়। তবু product page-এর comment-এ seller-কে জিজ্ঞেস করতে পারেন। Coupon থাকলে checkout-এ discount পাবেন।",
      banglish: "Dam seller-er deya fixed price — checkout-e sei damei payment hoy. Tobu product page-er comment-e seller-ke jiggesh korte paren. Coupon thakle checkout-e discount paben.",
      en: "Prices are the seller's fixed price, paid as shown at checkout. You can still ask the seller in the product page comments. A coupon gives a discount at checkout."
    }
  },
  {
    keys: ["warranty", "guarantee", "ওয়ারেন্টি", "গ্যারান্টি"],
    answer: {
      bn: "Warranty product আর seller অনুযায়ী আলাদা — description-এ লেখা থাকে। না পৌঁছানো, damaged বা ভুল product-এর ক্ষেত্রে ৩ দিনের মধ্যে জানালে refund policy প্রযোজ্য।",
      banglish: "Warranty product ar seller onujayi alada — description-e lekha thake. Na pouchhano, damaged ba bhul product-er khetre 3 diner moddhe janale refund policy projojjo.",
      en: "Warranty varies by product and seller — it is stated in the description. For non-delivery, damage or wrong items, the refund policy applies if you tell us within 3 days."
    }
  },
  {
    keys: ["scam", "fraud", "protarona", "bhuwa", "প্রতারণা", "ভুয়া", "ঠক"],
    answer: {
      bn: "সাবধান: শুধু Opperd checkout (bKash/Stripe) দিয়ে payment করুন। কেউ personal number-এ টাকা, OTP বা password চাইলে দেবেন না — সেটা scam। এমন কেউ message দিলে এখানে জানান, block করে দেব।",
      banglish: "Sabdhan: shudhu Opperd checkout (bKash/Stripe) diye payment korun. Keu personal number-e taka, OTP ba password chaile diben na — seta scam. Emon keu message dile ekhane janan, block kore dibo.",
      en: "Stay safe: only pay through Opperd checkout (bKash/Stripe). If anyone asks for money to a personal number, an OTP or your password, it is a scam — never share. Report them here and we will block them."
    }
  },
  {
    keys: ["report", "complain", "ovijog", "রিপোর্ট", "অভিযোগ"],
    answer: {
      bn: "অভিযোগটা বিস্তারিত এখানে লিখুন — product/order ID থাকলে সেটাও দিন। Admin team-এর কাছে পাঠিয়ে দিচ্ছি, reply এই chat-এই আসবে।",
      banglish: "Ovijogta bistarito ekhane likhun — product/order ID thakle setao din. Admin team-er kache pathiye dicchi, reply ei chat-ei ashbe.",
      en: "Write the complaint in detail here, with the product/order ID if you have it. I am sending it to the admin team; their reply will appear in this chat."
    },
    needsAdmin: true
  },
  {
    keys: ["app ache", "mobile app", "android app", "অ্যাপ আছে"],
    answer: {
      bn: "আলাদা app এখন নেই — opperd.com mobile browser-এই app-এর মতো চলে, bottom navigation সহ। 'Add to Home screen' করলে icon দিয়ে সরাসরি খুলতে পারবেন।",
      banglish: "Alada app ekhon nai — opperd.com mobile browser-ei app-er moto chole, bottom navigation shoho. 'Add to Home screen' korle icon diye shorashori khulte parben.",
      en: "There is no separate app yet — opperd.com runs like an app in the mobile browser, with bottom navigation. Use 'Add to Home screen' to open it from an icon."
    }
  },
  {
    keys: ["job", "chakri", "career", "চাকরি"],
    answer: {
      bn: "চাকরির তথ্য এই chat থেকে দেওয়া যায় না। তবে seller হিসেবে ফ্রি দোকান খুলে আয় শুরু করতে পারেন — Seller account খুলতে NID লাগবে। অন্য দরকার হলে লিখুন, admin-এর কাছে পাঠিয়ে দেব।",
      banglish: "Chakrir tottho ei chat theke deya jay na. Tobe seller hishebe free dokan khule aay shuru korte paren — Seller account khulte NID lagbe. Onno dorkar hole likhun, admin-er kache pathiye dibo.",
      en: "Job information is not available through this chat. But you can start earning with a free seller shop — a Seller Account needs an NID. For anything else, write here and I will pass it to admin."
    }
  },
  {
    keys: ["dhonnobad", "thank", "thanks", "শুকরিয়া", "ধন্যবাদ"],
    answer: {
      bn: "আপনাকেও ধন্যবাদ! আর কিছু জানার থাকলে জিজ্ঞেস করুন — product, order, payment, selling সব বিষয়েই সাহায্য করতে পারি।",
      banglish: "Apnakeo dhonnobad! Ar kichu janar thakle jiggesh korun — product, order, payment, selling shob bishoyei sahajjo korte pari.",
      en: "Thank you too! Ask me anything else — I can help with products, orders, payment and selling."
    }
  },
  {
    keys: ["bye", "allah hafez", "বিদায়", "আল্লাহ হাফেজ"],
    answer: {
      bn: "আল্লাহ হাফেজ! দরকার হলে আবার আসবেন — Opperd support সবসময় এখানেই আছে।",
      banglish: "Allah hafez! Dorkar hole abar ashben — Opperd support shobshomoy ekhanei ache.",
      en: "Goodbye! Come back anytime — Opperd support is always here."
    }
  },
  {
    keys: ["hello", "hi", "hey", "salam", "assalamu", "হ্যালো", "হাই", "আসসালামু", "kemon acho"],
    answer: {
      bn: "হ্যালো! Opperd-এ স্বাগতম। Product, order, payment, delivery, selling বা account — যেকোনো কিছু জিজ্ঞেস করুন, বাংলাতেই উত্তর দেব।",
      banglish: "Hello! Opperd-e shagotom. Product, order, payment, delivery, selling ba account — jekono kichu jiggesh korun, Banglish-ei uttor dibo.",
      en: "Hello! Welcome to Opperd. Ask me anything about products, orders, payment, delivery, selling or your account."
    }
  },
  {
    keys: ["help", "sahajjo", "problem", "somossa", "সাহায্য", "সমস্যা"],
    answer: {
      bn: "অবশ্যই, সমস্যাটা বিস্তারিত লিখুন — product, order, payment, login নাকি selling নিয়ে? উত্তর দিতে না পারলে সরাসরি admin team-এর কাছে পাঠিয়ে দেব, reply এই chat-এই আসবে।",
      banglish: "Obosshoi, somossata bistarito likhun — product, order, payment, login naki selling niye? Uttor dite na parle shorashori admin team-er kache pathiye dibo, reply ei chat-ei ashbe.",
      en: "Of course — describe the problem in detail: is it about a product, order, payment, login or selling? If I cannot answer, I will send it straight to the admin team and their reply will appear here."
    }
  }
];
var OFF_TOPIC_KEYS = [
  "weather",
  "abohawa",
  "আবহাওয়া",
  "football",
  "cricket",
  "খেলা",
  "movie",
  "cinema",
  "সিনেমা",
  "song",
  "gaan",
  "গান",
  "joke",
  "কৌতুক",
  "homework",
  "math solve",
  "অংক",
  "politics",
  "রাজনীতি",
  "news today",
  "খবর",
  "recipe",
  "রান্না",
  "horoscope",
  "রাশিফল",
  "poem",
  "কবিতা",
  "story bolo",
  "গল্প বলো",
  "girlfriend",
  "boyfriend",
  "biye korbo",
  "lottery number"
];
var OFF_TOPIC_REPLY = {
  bn: "দুঃখিত, আমি Opperd support — এই বিষয়ে সাহায্য করতে পারব না। তবে website-এর product, order, payment, delivery, selling বা account নিয়ে যেকোনো প্রশ্নের উত্তর দিতে পারি। Admin-এর সাথে কথা বলতে চাইলে 'admin' লিখুন।",
  banglish: "Dukkhito, ami Opperd support — ei bishoye sahajjo korte parbo na. Tobe website-er product, order, payment, delivery, selling ba account niye jekono proshner uttor dite pari. Admin-er sathe kotha bolte chaile 'admin' likhun.",
  en: "Sorry, I am Opperd support and cannot help with that topic. But I can answer anything about the website — products, orders, payment, delivery, selling or your account. Write 'admin' to talk to the admin team."
};
var UNKNOWN_REPLY = {
  bn: "ধন্যবাদ! এই প্রশ্নটার উত্তর আমি নিজে দিতে পারলাম না, তাই Opperd admin team-এর কাছে পাঠিয়ে দিয়েছি। তাদের reply এই chat-এই আসবে।",
  banglish: "Dhonnobad! Ei proshnotar uttor ami nije dite parlam na, tai Opperd admin team-er kache pathiye diyechi. Tader reply ei chat-ei ashbe.",
  en: "Thanks! I could not answer that myself, so I sent it to the Opperd admin team. Their reply will appear right here in this chat."
};
var ruleAnswer = (message, lang) => {
  const text = normalize(message);
  const words = wordsOf(message);
  let best = null;
  let bestScore = 0;
  for (const rule of RULES) {
    const score = scoreRule(text, words, rule);
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }
  if (best && bestScore >= 3) {
    return { reply: best.answer[lang], needsAdmin: Boolean(best.needsAdmin) };
  }
  return null;
};
var offTopicAnswer = (message, lang) => {
  const text = normalize(message);
  const words = wordsOf(message);
  const hit = OFF_TOPIC_KEYS.some((key) => {
    const k = normalize(key);
    return k.includes(" ") ? text.includes(k) : words.some((w) => wordMatches(w, k));
  });
  return hit ? OFF_TOPIC_REPLY[lang] : null;
};
var STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "please",
  "want",
  "need",
  "buy",
  "price",
  "ache",
  "achi",
  "chai",
  "lagbe",
  "kinbo",
  "kinte",
  "dam",
  "koto",
  "taka",
  "product",
  "products",
  "pawa",
  "jabe",
  "ki",
  "kivabe",
  "amar",
  "ami",
  "apnar",
  "ekta",
  "kono",
  "hobe",
  "korbo",
  "dao",
  "din",
  "dekhao",
  "আছে",
  "চাই",
  "লাগবে",
  "কিনব",
  "দাম",
  "কত",
  "টাকা",
  "কী",
  "আমার",
  "একটা",
  "কোনো",
  "দাও",
  "দেখাও",
  "পাওয়া",
  "যাবে"
]);
var CATEGORY_ALIASES = {
  electronics: "Electronics",
  electronic: "Electronics",
  gadget: "Electronics",
  phone: "Electronics",
  mobile: "Electronics",
  laptop: "Electronics",
  computer: "Electronics",
  tv: "Electronics",
  ইলেকট্রনিক্স: "Electronics",
  furniture: "Furniture",
  sofa: "Furniture",
  chair: "Furniture",
  table: "Furniture",
  bed: "Furniture",
  আসবাব: "Furniture",
  সোফা: "Furniture",
  vehicle: "Vehicles",
  car: "Vehicles",
  bike: "Vehicles",
  motorcycle: "Vehicles",
  গাড়ি: "Vehicles",
  বাইক: "Vehicles",
  fashion: "Fashion",
  dress: "Fashion",
  shirt: "Fashion",
  shoes: "Fashion",
  পোশাক: "Fashion",
  জামা: "Fashion",
  জুতা: "Fashion",
  home: "Home",
  kitchen: "Home",
  রান্নাঘর: "Home",
  sports: "Sports",
  খেলাধুলা: "Sports",
  baby: "Baby & Kids",
  kids: "Baby & Kids",
  বাচ্চা: "Baby & Kids",
  music: "Music",
  guitar: "Music",
  গিটার: "Music",
  বাদ্যযন্ত্র: "Music"
};
var productSearchAnswer = async (message, lang) => {
  const words = wordsOf(message).filter((w) => w.length >= 3 && !STOP_WORDS.has(w)).slice(0, 6);
  if (words.length === 0)
    return null;
  const categoryNames = [
    ...new Set(words.map((w) => CATEGORY_ALIASES[w]).filter(Boolean))
  ];
  const searchWords = words.filter((w) => !CATEGORY_ALIASES[w]);
  const or = [];
  for (const word of searchWords) {
    or.push({ productTitle: { contains: word, mode: "insensitive" } });
    or.push({ description: { contains: word, mode: "insensitive" } });
    or.push({ tags: { has: word } });
  }
  for (const name of categoryNames) {
    or.push({ category: { name: { contains: name, mode: "insensitive" } } });
  }
  if (or.length === 0)
    return null;
  const products = await prisma.product.findMany({
    where: {
      isDeleted: false,
      status: { in: [ProductStatus8.ACTIVE, ProductStatus8.OUT_OF_STOCK] },
      OR: or
    },
    select: {
      id: true,
      productTitle: true,
      price: true,
      currency: true,
      quantity: true,
      status: true,
      category: { select: { name: true } }
    },
    take: 5,
    orderBy: [{ likeCount: "desc" }, { createdAt: "desc" }]
  });
  if (products.length === 0)
    return null;
  const lines = products.map((p) => {
    const stock = p.status === ProductStatus8.OUT_OF_STOCK || p.quantity <= 0 ? "Stock out" : `${p.quantity} in stock`;
    return `• ${p.productTitle} (${p.category.name}) — ${p.currency} ${Number(p.price)} (${stock}) — opperd.com/products/${p.id}`;
  });
  const intro = {
    bn: "আপনার জন্য Opperd-এ এগুলো পেয়েছি:",
    banglish: "Apnar jonno Opperd-e egulo peyechi:",
    en: "Here is what I found on Opperd:"
  };
  const outro = {
    bn: "কিনতে link-এ গিয়ে Buy Now চাপুন।",
    banglish: "Kinte link-e giye Buy Now chapun.",
    en: "Open the link and tap Buy Now to order."
  };
  return `${intro[lang]}
${lines.join(`
`)}
${outro[lang]}`;
};
var aiAnswer = async (message) => {
  if (!AI_KEY)
    return null;
  try {
    const res = await fetch(AI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${AI_KEY}`
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [
          {
            role: "system",
            content: "You are Opperd support assistant for opperd.com, a Bangladeshi marketplace (second-hand and new products). Payment: bKash and Stripe only, buyer pays converted amount in own currency. Never ask for OTP, password, or personal payment numbers. Answer briefly in the customer's language (Bangla, Banglish or English)."
          },
          { role: "user", content: message }
        ],
        max_tokens: 400
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!res.ok)
      return null;
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
};
var getConversation = async (visitorId, userId) => {
  const existing = await prisma.supportConversation.findUnique({
    where: { visitorId }
  });
  if (existing) {
    if (userId && !existing.userId) {
      return prisma.supportConversation.update({
        where: { id: existing.id },
        data: { userId }
      });
    }
    return existing;
  }
  return prisma.supportConversation.create({
    data: { visitorId, userId: userId ?? null }
  });
};
var sendMessage = async (visitorId, message, userId) => {
  const body = message.trim().slice(0, 1000);
  if (!visitorId || visitorId.length < 8 || visitorId.length > 64) {
    throw new AppError(status29.BAD_REQUEST, "Invalid visitor id");
  }
  if (!body)
    throw new AppError(status29.BAD_REQUEST, "Message is empty");
  const block = await prisma.supportBlock.findUnique({ where: { visitorId } });
  if (block && block.blockedUntil > new Date) {
    throw new AppError(status29.TOO_MANY_REQUESTS, `Chat temporarily blocked until ${block.blockedUntil.toISOString()} due to spam/scam activity.`);
  }
  const conversation = await getConversation(visitorId, userId);
  const scamReason = detectScam(body);
  const tenMinutesAgo = new Date(Date.now() - 10 * 60000);
  const repeats = await prisma.supportMessage.count({
    where: {
      conversationId: conversation.id,
      sender: "CUSTOMER",
      body,
      createdAt: { gte: tenMinutesAgo }
    }
  });
  await prisma.supportMessage.create({
    data: {
      conversationId: conversation.id,
      sender: "CUSTOMER",
      body,
      flagged: Boolean(scamReason)
    }
  });
  let reply;
  let needsAdmin = false;
  const lang = detectLang(body);
  if (scamReason) {
    const oneHourAgo = new Date(Date.now() - 60 * 60000);
    const offenses = await prisma.supportMessage.count({
      where: {
        conversationId: conversation.id,
        sender: "CUSTOMER",
        flagged: true,
        createdAt: { gte: oneHourAgo }
      }
    });
    if (offenses >= 3) {
      await blockVisitor(visitorId, scamReason, 60);
      reply = {
        bn: "বারবার spam/scam ধরনের message পাঠানোয় chat ১ ঘণ্টার জন্য block করা হয়েছে। Opperd support কখনো OTP, password বা personal payment number চায় না।",
        banglish: "Barbar spam/scam dhoroner message pathanoay chat 1 ghontar jonno block kora hoyeche. Opperd support kokhono OTP, password ba personal payment number chay na.",
        en: "Your chat has been temporarily blocked for 1 hour due to repeated spam/scam patterns. Opperd support never asks for OTP, password or personal payment numbers."
      }[lang];
    } else {
      reply = {
        bn: "এই message-টা spam/scam ধরনের (link, phone বা payment number) মনে হওয়ায় block করা হয়েছে। Opperd নিয়ে আসল প্রশ্নটা লিখুন — product, order, payment বা account। বারবার এমন পাঠালে chat temporary block হয়ে যাবে।",
        banglish: "Ei message-ta spam/scam dhoroner (link, phone ba payment number) mone howay block kora hoyeche. Opperd niye asol proshnota likhun — product, order, payment ba account. Barbar emon pathale chat temporary block hoye jabe.",
        en: "That message looks like spam/scam content (link, phone or payment number), so it was blocked. Please write your real question about Opperd — product, order, payment or account. Repeating this will temporarily block the chat."
      }[lang];
    }
  } else if (repeats >= 3) {
    await blockVisitor(visitorId, "repeated message", 30);
    reply = {
      bn: "একই message বারবার পাঠানোয় chat ৩০ মিনিটের জন্য বন্ধ রাখা হয়েছে। আপনার প্রশ্ন আমাদের কাছে আছে — admin-এর reply এখানেই আসবে।",
      banglish: "Ek-i message barbar pathanoay chat 30 minute-er jonno bondho rakha hoyeche. Apnar proshno amader kache ache — admin-er reply ekhanei ashbe.",
      en: "You sent the same message many times, so chat is paused for 30 minutes. Your question is already with us — the admin reply will appear here."
    }[lang];
    needsAdmin = true;
  } else {
    const ai = await aiAnswer(body);
    if (ai) {
      reply = ai;
    } else {
      const ruled = ruleAnswer(body, lang);
      const product = ruled ? null : await productSearchAnswer(body, lang);
      const offTopic = ruled || product ? null : offTopicAnswer(body, lang);
      if (ruled) {
        reply = ruled.reply;
        needsAdmin = ruled.needsAdmin;
      } else if (product) {
        reply = product;
      } else if (offTopic) {
        reply = offTopic;
      } else {
        needsAdmin = true;
        reply = UNKNOWN_REPLY[lang];
      }
    }
  }
  const botMessage = await prisma.supportMessage.create({
    data: { conversationId: conversation.id, sender: "BOT", body: reply }
  });
  await prisma.supportConversation.update({
    where: { id: conversation.id },
    data: {
      status: needsAdmin ? "OPEN" : "ANSWERED",
      lastMessageAt: new Date
    }
  });
  return { reply: botMessage, needsAdmin };
};
var getMessages = async (visitorId) => {
  const conversation = await prisma.supportConversation.findUnique({
    where: { visitorId },
    include: {
      messages: { orderBy: { createdAt: "asc" }, take: 100 }
    }
  });
  return conversation?.messages ?? [];
};
var adminListConversations = async () => {
  return prisma.supportConversation.findMany({
    orderBy: { lastMessageAt: "desc" },
    take: 50,
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 20 }
    }
  });
};
var adminReply = async (conversationId, body) => {
  const text = body.trim().slice(0, 2000);
  if (!text)
    throw new AppError(status29.BAD_REQUEST, "Reply is empty");
  const conversation = await prisma.supportConversation.findUnique({
    where: { id: conversationId }
  });
  if (!conversation)
    throw new AppError(status29.NOT_FOUND, "Conversation not found");
  const message = await prisma.supportMessage.create({
    data: { conversationId, sender: "ADMIN", body: text }
  });
  await prisma.supportConversation.update({
    where: { id: conversationId },
    data: { status: "ANSWERED", lastMessageAt: new Date }
  });
  return message;
};
var adminClose = async (conversationId) => {
  return prisma.supportConversation.update({
    where: { id: conversationId },
    data: { status: "CLOSED" }
  });
};
var adminListBlocks = async () => {
  return prisma.supportBlock.findMany({
    orderBy: { blockedUntil: "desc" },
    take: 50
  });
};
var adminUnblock = async (id) => {
  return prisma.supportBlock.delete({ where: { id } });
};
var supportService = {
  sendMessage,
  getMessages,
  adminListConversations,
  adminReply,
  adminClose,
  adminListBlocks,
  adminUnblock
};

// src/modules/support/support.controller.ts
var sendMessage2 = catchAsync(async (req, res) => {
  const data = await supportService.sendMessage(String(req.body?.visitorId ?? ""), String(req.body?.message ?? ""), req.user?.id);
  sendResponse(res, {
    status: status30.OK,
    success: true,
    message: "Reply generated",
    data
  });
});
var getMessages2 = catchAsync(async (req, res) => {
  const data = await supportService.getMessages(String(req.params.visitorId ?? ""));
  sendResponse(res, {
    status: status30.OK,
    success: true,
    message: "Messages fetched",
    data
  });
});
var adminList = catchAsync(async (_req, res) => {
  const data = await supportService.adminListConversations();
  sendResponse(res, {
    status: status30.OK,
    success: true,
    message: "Conversations fetched",
    data
  });
});
var adminReply2 = catchAsync(async (req, res) => {
  const data = await supportService.adminReply(String(req.params.id), String(req.body?.message ?? ""));
  sendResponse(res, {
    status: status30.OK,
    success: true,
    message: "Reply sent",
    data
  });
});
var adminClose2 = catchAsync(async (req, res) => {
  const data = await supportService.adminClose(String(req.params.id));
  sendResponse(res, {
    status: status30.OK,
    success: true,
    message: "Conversation closed",
    data
  });
});
var adminBlocks = catchAsync(async (_req, res) => {
  const data = await supportService.adminListBlocks();
  sendResponse(res, {
    status: status30.OK,
    success: true,
    message: "Blocked list fetched",
    data
  });
});
var adminUnblock2 = catchAsync(async (req, res) => {
  const data = await supportService.adminUnblock(String(req.params.id));
  sendResponse(res, {
    status: status30.OK,
    success: true,
    message: "Visitor unblocked",
    data
  });
});
var supportController = {
  sendMessage: sendMessage2,
  getMessages: getMessages2,
  adminList,
  adminReply: adminReply2,
  adminClose: adminClose2,
  adminBlocks,
  adminUnblock: adminUnblock2
};

// src/modules/support/support.route.ts
var router15 = Router15();
var chatLimiter = rateLimit3({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many messages, please wait a few minutes."
  }
});
router15.post("/chat", chatLimiter, supportController.sendMessage);
router15.get("/chat/:visitorId/messages", supportController.getMessages);
router15.get("/admin/conversations", checkAuth(Role22.SUPER_ADMIN, Role22.CX_ADMIN), supportController.adminList);
router15.post("/admin/conversations/:id/reply", checkAuth(Role22.SUPER_ADMIN, Role22.CX_ADMIN), supportController.adminReply);
router15.patch("/admin/conversations/:id/close", checkAuth(Role22.SUPER_ADMIN, Role22.CX_ADMIN), supportController.adminClose);
router15.get("/admin/blocks", checkAuth(Role22.SUPER_ADMIN, Role22.CX_ADMIN), supportController.adminBlocks);
router15.delete("/admin/blocks/:id", checkAuth(Role22.SUPER_ADMIN), supportController.adminUnblock);
var supportRoutes = router15;

// src/routes/index.ts
var router16 = Router16();
router16.use("/auth", authRoutes);
router16.use("/products", productRoutes);
router16.use("/categories", categoryRoutes);
router16.use("/payments", paymentRoutes);
router16.use("/media", mediaRoutes);
router16.use("/orders", orderRoutes);
router16.use("/dashboard", dashboardRoutes);
router16.use("/coupons", couponRoutes);
router16.use("/site-settings", siteSettingRoutes);
router16.use("/account", accountRoutes);
router16.use("/analytics", analyticsRoutes);
router16.use("/notifications", notificationRoutes);
router16.use("/seller", sellerRoutes);
router16.use("/translate", translateRoutes);
router16.use("/support", supportRoutes);
var apiRoutes = router16;

// src/app.ts
import path4 from "path";

// src/shared/middlewares/notFound.ts
import status31 from "http-status";
function notFound(req, res) {
  res.status(status31.NOT_FOUND).json({
    message: `Can't find ${req.originalUrl} on this server!`,
    path: req.originalUrl,
    date: Date()
  });
}

// src/shared/middlewares/errorHandler.ts
import status32 from "http-status";
import { Prisma as Prisma8 } from "@prisma/client";
import { ZodError } from "zod";
var errorHandler = (err, req, res, _next) => {
  const isDevelopment = envVars.NODE_ENV === "development";
  let statusCode = status32.INTERNAL_SERVER_ERROR;
  let message = "Internal Server Error";
  let errors;
  let stack;
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    stack = err.stack;
  } else if (err instanceof ZodError) {
    statusCode = status32.BAD_REQUEST;
    message = "Validation failed";
    errors = err.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message
    }));
    stack = err.stack;
  } else if (err instanceof Prisma8.PrismaClientKnownRequestError) {
    stack = err.stack;
    if (err.code === "P2025") {
      statusCode = status32.NOT_FOUND;
      message = "Record not found";
    } else if (err.code === "P2002") {
      statusCode = status32.CONFLICT;
      message = "Duplicate value: a record with this value already exists";
    } else if (err.code === "P2003") {
      statusCode = status32.BAD_REQUEST;
      message = "Related record not found";
    } else {
      message = isDevelopment ? err.message : "Database error";
    }
  } else if (err instanceof Error && err.name === "MulterError") {
    statusCode = status32.BAD_REQUEST;
    message = err.code === "LIMIT_FILE_SIZE" ? `File too large. Max ${envVars.MEDIA_MAX_FILE_SIZE_MB}MB per image.` : `Upload failed: ${err.message}`;
    stack = err.stack;
  } else if (err instanceof SyntaxError && "body" in err) {
    statusCode = status32.BAD_REQUEST;
    message = "Invalid JSON in request body";
    stack = err.stack;
  } else if (err instanceof Error) {
    const code = err.statusCode ?? err.status;
    if (typeof code === "number" && code >= 400 && code < 500) {
      statusCode = code;
      message = /invalid email/i.test(err.message) ? "A valid email is required" : err.message;
    } else {
      message = isDevelopment ? err.message : "Internal Server Error";
    }
    stack = err.stack;
  }
  if (statusCode >= 500) {
    logger.error(`Global Error Handler: ${req.method} ${req.originalUrl} -> ${statusCode}`, err);
  } else {
    logger.warn(`${req.method} ${req.originalUrl} -> ${statusCode}: ${message}`);
  }
  const errorResponse = {
    success: false,
    message,
    ...errors ? { errors } : {},
    stack: isDevelopment ? stack : undefined
  };
  res.status(statusCode).json(errorResponse);
};
var globalErrorHandler = errorHandler;

// src/config/compression.ts
import { gzip } from "node:zlib";
var compression = (req, res, next) => {
  const acceptsGzip = String(req.headers["accept-encoding"] ?? "").includes("gzip");
  if (!acceptsGzip)
    return next();
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    const raw = JSON.stringify(body);
    if (raw.length < 1024 || res.getHeader("Content-Encoding") || res.headersSent) {
      return originalJson(body);
    }
    gzip(raw, (error, compressed) => {
      if (error || res.headersSent) {
        if (!res.headersSent)
          originalJson(body);
        return;
      }
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Vary", "Accept-Encoding");
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.removeHeader("Content-Length");
      res.end(compressed);
    });
    return res;
  };
  next();
};

// src/app.ts
var app = express2();
app.set("query parser", (str) => qs.parse(str));
app.set("view engine", "ejs");
app.set("views", path4.resolve(process.cwd(), `src/templates`));
app.set("trust proxy", 1);
app.use(helmet());
app.use(compression);
app.use(httpLogger);
app.use(cors);
app.use(globalLimiter);
app.use(cookieParser());
app.use("/api/v1/payments/stripe/webhook", express2.raw({ type: "application/json", limit: "1mb" }));
app.use(express2.json({ limit: "1mb" }));
app.use(express2.urlencoded({ extended: true, limit: "1mb" }));
app.get("/", (_req, res) => {
  res.status(200).json({
    title: "Welcome to Opperd Official API",
    description: "Built with Express - A production-ready Express template with TypeScript, security, and best practices.",
    version: "1.0.0",
    docs: "https://github.com/mahmud-reza-rafsun/opperd"
  });
});
app.get("/health", async (req, res) => {
  if (req.query.db === "1") {
    try {
      await Promise.resolve().then(() => init_prisma());
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      return res.status(503).json({ success: false, message: "Database unreachable" });
    }
  }
  const missingCritical = criticalEnvVars.filter((name) => missingEnvVars.includes(name));
  res.status(missingCritical.length ? 503 : 200).json({
    success: missingCritical.length === 0,
    message: missingCritical.length ? "Server is not configured yet. Missing environment variables: " + missingCritical.join(", ") : "OK",
    missingEnv: missingEnvVars
  });
});
app.use("/api/v1", (_req, res, next) => {
  const missingCritical = criticalEnvVars.filter((name) => missingEnvVars.includes(name));
  if (missingCritical.length > 0) {
    return res.status(503).json({
      success: false,
      message: "Server is not configured yet. Missing environment variables: " + missingCritical.join(", ") + ". Registration and login will work once these are set.",
      missingEnv: missingCritical
    });
  }
  next();
});
app.use("/api/v1", apiRoutes);
app.use(notFound);
app.use(globalErrorHandler);

// src/vercel.ts
var vercel_default = app;
export {
  vercel_default as default
};
