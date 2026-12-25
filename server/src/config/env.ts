import dotenv from "dotenv";
import status from "http-status";
import path from "path";
import { AppError } from "../shared/errors/appError";

dotenv.config({ path: path.join(process.cwd(), ".env") });

interface EnvConfig {
  NODE_ENV: string;
  PORT: string;
  APP_NAME?: string;
  APP_URL: string;
  DATABASE_URL: string;
  FRONTEND_URL: string;
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN: string;
  BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE: string;
  ACCESS_TOKEN_SECRET: string;
  ACCESS_TOKEN_EXPIRES_IN: string;
  REFRESH_TOKEN_SECRET: string;
  REFRESH_TOKEN_EXPIRES_IN: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_CALLBACK_URL: string;
  EMAIL_SENDER: {
    SMTP_USER: string;
    SMTP_PASS: string;
    SMTP_HOST: string;
    SMTP_PORT: string;
    SMTP_FROM: string;
  };
  CLOUDINARY: {
    CLOUDINARY_CLOUD_NAME: string;
    CLOUDINARY_API_KEY: string;
    CLOUDINARY_API_SECRET: string;
    CLOUDINARY_UPLOAD_PRESET: string;
  };
  RATE_LIMIT_WINDOW_MS: string
  RATE_LIMIT_MAX_REQUESTS: string
  // Platform commission percent (default 10). Order PAID hole
  // seller earning theke ei percent kata hoy.
  PLATFORM_COMMISSION_PERCENT: number;
  // Optional: thakle cache Redis-e, na thakle in-memory.
  REDIS_URL?: string;
  CACHE_TTL_SECONDS: number;
  MEDIA_MAX_FILE_SIZE_MB: number;
  MEDIA_MAX_FILES: number;
}

const parsePositiveInt = (value: string | undefined, fallback: number) => {
  const parsed = parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parseCommissionPercent = (value: string | undefined) => {
  if (!value) return 10;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    throw new AppError(
      status.INTERNAL_SERVER_ERROR,
      "PLATFORM_COMMISSION_PERCENT must be a number between 0 and 100.",
    );
  }
  return parsed;
};

// Env missing thakleo app crash korbe na: non-secret jinish-e default,
// secret/DB missing hole naam list kore rakha hoy (missingEnvVars) —
// app.ts tokhon clear 503 error dey, FUNCTION_INVOCATION_FAILED noy.
const isPlaceholder = (value: string | undefined) =>
  !value || value.startsWith("your_");

const PROD_BACKEND_URL = "https://opperd-server-one.vercel.app";
const PROD_FRONTEND_URL = "https://opperd.com";
const isProd = process.env.NODE_ENV === "production" || !!process.env.VERCEL;

export const missingEnvVars: string[] = [];

// Registration/login cholte je env gulo na holei noy
export const criticalEnvVars = [
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "ACCESS_TOKEN_SECRET",
  "REFRESH_TOKEN_SECRET",
];

const loadEnvVars = (): EnvConfig => {
  const requiredEnvVars = [
    "DATABASE_URL",
    "BETTER_AUTH_SECRET",
    "ACCESS_TOKEN_SECRET",
    "REFRESH_TOKEN_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "EMAIL_SENDER_SMTP_USER",
    "EMAIL_SENDER_SMTP_PASS",
  ];

  requiredEnvVars.forEach((varName) => {
    if (isPlaceholder(process.env[varName])) {
      missingEnvVars.push(varName);
    }
  });

  if (missingEnvVars.length > 0) {
    console.warn(
      `[env] Missing environment variables: ${missingEnvVars.join(", ")}`,
    );
  }

  const backendUrl =
    process.env.APP_URL || (isProd ? PROD_BACKEND_URL : "http://localhost:5000");
  const frontendUrl =
    process.env.FRONTEND_URL ||
    (isProd ? PROD_FRONTEND_URL : "http://localhost:3000");

  return {
    NODE_ENV: process.env.NODE_ENV || (isProd ? "production" : "development"),
    PORT: process.env.PORT || "5000",
    APP_NAME: process.env.APP_NAME ?? "Opperd",
    APP_URL: backendUrl,
    DATABASE_URL: process.env.DATABASE_URL || "",
    FRONTEND_URL: frontendUrl,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || backendUrl,
    // Missing hole placeholder: better-auth production-e empty/default
    // secret-e throw kore puro function crash kore. Asol secret na thakle
    // app.ts /api/v1-te 503 diye block kore, tai placeholder kokhono
    // real auth-e use hobe na.
    BETTER_AUTH_SECRET: isPlaceholder(process.env.BETTER_AUTH_SECRET)
      ? "opperd-missing-env-placeholder-secret-not-for-production"
      : (process.env.BETTER_AUTH_SECRET as string),
    BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN:
      process.env.BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN || "1d",
    BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE:
      process.env.BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE || "1d",
    ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET || "",
    ACCESS_TOKEN_EXPIRES_IN: process.env.ACCESS_TOKEN_EXPIRES_IN || "1d",
    REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET || "",
    REFRESH_TOKEN_EXPIRES_IN: process.env.REFRESH_TOKEN_EXPIRES_IN || "7d",
    GOOGLE_CLIENT_ID: isPlaceholder(process.env.GOOGLE_CLIENT_ID)
      ? ""
      : (process.env.GOOGLE_CLIENT_ID as string),
    GOOGLE_CLIENT_SECRET: isPlaceholder(process.env.GOOGLE_CLIENT_SECRET)
      ? ""
      : (process.env.GOOGLE_CLIENT_SECRET as string),
    GOOGLE_CALLBACK_URL:
      process.env.GOOGLE_CALLBACK_URL ||
      `${backendUrl}/api/auth/callback/google`,
    EMAIL_SENDER: {
      SMTP_USER: process.env.EMAIL_SENDER_SMTP_USER || "",
      SMTP_PASS: process.env.EMAIL_SENDER_SMTP_PASS || "",
      SMTP_HOST: process.env.EMAIL_SENDER_SMTP_HOST || "smtp.gmail.com",
      SMTP_PORT: process.env.EMAIL_SENDER_SMTP_PORT || "465",
      SMTP_FROM:
        process.env.EMAIL_SENDER_SMTP_FROM ||
        process.env.EMAIL_SENDER_SMTP_USER ||
        "",
    },
    CLOUDINARY: {
      CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME ?? "",
      CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY ?? "",
      CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET ?? "",
      CLOUDINARY_UPLOAD_PRESET: process.env.CLOUDINARY_UPLOAD_PRESET ?? "",
    },
    RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS || "900000",
    RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS || "3000",
    PLATFORM_COMMISSION_PERCENT: parseCommissionPercent(
      process.env.PLATFORM_COMMISSION_PERCENT,
    ),
    REDIS_URL: process.env.REDIS_URL || undefined,
    CACHE_TTL_SECONDS: parsePositiveInt(process.env.CACHE_TTL_SECONDS, 60),
    MEDIA_MAX_FILE_SIZE_MB: parsePositiveInt(
      process.env.MEDIA_MAX_FILE_SIZE_MB,
      5,
    ),
    MEDIA_MAX_FILES: parsePositiveInt(process.env.MEDIA_MAX_FILES, 10),
  };
};

export const envVars = loadEnvVars();
