import status from "http-status";
import Stripe from "stripe";
import { AppError } from "../../shared/errors/appError";

// Payment env gulo optional — na thakle server boot hobe, kintu payment
// endpoint clear 503 dibe. Tai envVars (required-check) na use kore
// process.env theke lazily pora hoy. Secret kokhono log kora hoy na.

const notConfigured = (missing: string[]) =>
  new AppError(
    status.SERVICE_UNAVAILABLE,
    `payment not configured (missing: ${missing.join(", ")})`,
  );

export const frontendUrl = (): string =>
  (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");

export const backendUrl = (): string =>
  (process.env.BACKEND_URL || process.env.APP_URL || "http://localhost:5000").replace(
    /\/$/,
    "",
  );

let stripeClient: Stripe | null = null;

export const getStripe = (): Stripe => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) throw notConfigured(["STRIPE_SECRET_KEY"]);
  if (!stripeClient) stripeClient = new Stripe(secretKey);
  return stripeClient;
};

export const getStripeWebhookSecret = (): string => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw notConfigured(["STRIPE_WEBHOOK_SECRET"]);
  return secret;
};

export interface SslCommerzConfig {
  storeId: string;
  storePassword: string;
  isLive: boolean;
  sessionUrl: string;
  validationUrl: string;
}

export const getSslCommerzConfig = (): SslCommerzConfig => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  const missing: string[] = [];
  if (!storeId) missing.push("SSLCOMMERZ_STORE_ID");
  if (!storePassword) missing.push("SSLCOMMERZ_STORE_PASSWORD");
  if (missing.length > 0) throw notConfigured(missing);

  const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";
  const base = isLive
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";
  return {
    storeId: storeId as string,
    storePassword: storePassword as string,
    isLive,
    sessionUrl: `${base}/gwprocess/v4/api.php`,
    validationUrl: `${base}/validator/api/validationserverAPI.php`,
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
