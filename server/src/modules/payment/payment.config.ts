import status from "http-status";
import Stripe from "stripe";
import { envVars } from "../../config/env";
import { AppError } from "../../shared/errors/appError";

// Payment env gulo optional — na thakle server boot hobe, kintu payment
// endpoint clear 503 dibe. Tai envVars (required-check) na use kore
// process.env theke lazily pora hoy. Secret kokhono log kora hoy na.

// .env.example er placeholder (your_...) bosiye dileo configured dhora hobe
// na — clear 503 ashbe, gateway te giye vul credential e fail korbe na.
const envValue = (name: string): string | undefined => {
  const value = process.env[name]?.trim();
  if (!value || /^your[_-]/i.test(value) || /placeholder/i.test(value)) {
    return undefined;
  }
  return value;
};

const notConfigured = (missing: string[]) =>
  new AppError(
    status.SERVICE_UNAVAILABLE,
    `payment not configured (missing: ${missing.join(", ")})`,
  );

// envVars-e production fallback ache (opperd.com / deployed backend) —
// FRONTEND_URL/APP_URL na thakleo payment redirect localhost-e jabe na.
export const frontendUrl = (): string =>
  (process.env.FRONTEND_URL || envVars.FRONTEND_URL).replace(/\/+$/, "");

export const backendUrl = (): string =>
  (process.env.BACKEND_URL || process.env.APP_URL || envVars.APP_URL).replace(
    /\/+$/,
    "",
  );

let stripeClient: Stripe | null = null;

export const getStripe = (): Stripe => {
  const secretKey = envValue("STRIPE_SECRET_KEY");
  if (!secretKey) throw notConfigured(["STRIPE_SECRET_KEY"]);
  if (!stripeClient) stripeClient = new Stripe(secretKey);
  return stripeClient;
};

export const getStripeWebhookSecret = (): string => {
  const secret = envValue("STRIPE_WEBHOOK_SECRET");
  if (!secret) throw notConfigured(["STRIPE_WEBHOOK_SECRET"]);
  return secret;
};

export interface BkashConfig {
  appKey: string;
  appSecret: string;
  username: string;
  password: string;
  isLive: boolean;
  baseUrl: string;
}

// bKash direct merchant (tokenized checkout). Merchant account approve hole
// app key/secret + username/password pawa jay. Sandbox default (safe):
// live er jonno BKASH_IS_LIVE=true explicit lagbe.
export const getBkashConfig = (): BkashConfig => {
  const appKey = envValue("BKASH_APP_KEY");
  const appSecret = envValue("BKASH_APP_SECRET");
  const username = envValue("BKASH_USERNAME");
  const password = envValue("BKASH_PASSWORD");
  const missing: string[] = [];
  if (!appKey) missing.push("BKASH_APP_KEY");
  if (!appSecret) missing.push("BKASH_APP_SECRET");
  if (!username) missing.push("BKASH_USERNAME");
  if (!password) missing.push("BKASH_PASSWORD");
  if (missing.length > 0) throw notConfigured(missing);

  const isLive = ["true", "1", "yes"].includes(
    (process.env.BKASH_IS_LIVE || "").trim().toLowerCase(),
  );
  return {
    appKey: appKey as string,
    appSecret: appSecret as string,
    username: username as string,
    password: password as string,
    isLive,
    baseUrl: isLive
      ? "https://tokenized.pay.bka.sh/v1.2.0-beta"
      : "https://tokenized.sandbox.bka.sh/v1.2.0-beta",
  };
};

// Secret chara error log — context + id gulo thakbe, credential/signature na.
export const logPaymentError = (
  context: string,
  error: unknown,
  meta: Record<string, unknown> = {},
): void => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[payment] ${context}: ${message}`, meta);
};

export const logPaymentInfo = (
  context: string,
  meta: Record<string, unknown> = {},
): void => {
  console.log(`[payment] ${context}`, meta);
};
