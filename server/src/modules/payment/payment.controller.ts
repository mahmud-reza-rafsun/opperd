import { Request, Response } from "express";
import status from "http-status";
import { AppError } from "../../shared/errors/appError";
import { catchAsync } from "../../shared/utils/catchAsync";
import {
  frontendUrl,
  getBkashConfig,
  getStripe,
  getStripeWebhookSecret,
  logPaymentError,
} from "./payment.config";
import { paymentService } from "./payment.service";

const requireOrderId = (req: Request): string => {
  const orderId = (req.body as { orderId?: unknown } | undefined)?.orderId;
  if (typeof orderId !== "string" || orderId.trim() === "") {
    throw new AppError(status.BAD_REQUEST, "orderId is required");
  }
  return orderId.trim();
};

const buyerOf = (req: Request) => ({
  id: req.user.id,
  name: req.user.name,
  email: req.user.email,
  // Retry-te purono order-er converted charge lock korte buyer desh
  countryCode:
    typeof (req.body as { buyerCountryCode?: unknown })?.buyerCountryCode === "string"
      ? ((req.body as { buyerCountryCode: string }).buyerCountryCode.trim().toUpperCase() || undefined)
      : undefined,
});

const createStripeCheckout = catchAsync(async (req: Request, res: Response) => {
  getStripe(); // env na thakle agei clear 503, onno validation er age
  const orderId = requireOrderId(req);
  const { url, paymentId } = await paymentService.createStripeCheckout(
    orderId,
    buyerOf(req),
  );
  // Frontend contract { url } + project er standard wrapper duitai rakha holo.
  res.status(status.OK).json({
    success: true,
    message: "Stripe checkout session created",
    url,
    data: { url, paymentId },
  });
});

const stripeWebhook = catchAsync(async (req: Request, res: Response) => {
  // Env na thakle signature check er agei clear 503.
  const stripe = getStripe();
  const webhookSecret = getStripeWebhookSecret();

  const signature = req.headers["stripe-signature"];
  if (typeof signature !== "string" || signature === "") {
    throw new AppError(status.BAD_REQUEST, "Missing stripe-signature header");
  }

  // Raw body lagbe signature verify er jonno. app.ts e global express.json()
  // agei chole bole req.body object hoye jete pare — tokhon re-serialize kore
  // try kora hoy (key order thake, tobu exact byte nao milte pare).
  // Sothik fix: app.ts e /api/v1/payments/stripe/webhook er jonno
  // express.raw() global json parser er AGE bosano.
  const rawBody: Buffer | string = Buffer.isBuffer(req.body)
    ? req.body
    : JSON.stringify(req.body ?? {});

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    // Signature/secret log na kore shudhu karon ta.
    logPaymentError("stripe webhook signature verification failed", error);
    throw new AppError(status.BAD_REQUEST, "Invalid Stripe webhook signature");
  }

  await paymentService.handleStripeEvent(event);
  res.status(status.OK).json({ received: true });
});

const createBkashPayment = catchAsync(async (req: Request, res: Response) => {
  getBkashConfig(); // env na thakle agei clear 503
  const orderId = requireOrderId(req);
  const { gatewayUrl, paymentId } = await paymentService.createBkashPayment(
    orderId,
    buyerOf(req),
  );
  res.status(status.OK).json({
    success: true,
    message: "bKash payment created",
    gatewayUrl,
    data: { gatewayUrl, paymentId },
  });
});

const redirectToOrder = (
  res: Response,
  orderId: string | undefined,
  payment: "success" | "failed" | "cancelled",
) => {
  const target = orderId
    ? `${frontendUrl()}/orders/${encodeURIComponent(orderId)}?payment=${payment}`
    : `${frontendUrl()}/orders?payment=${payment}`;
  res.redirect(status.SEE_OTHER, target);
};

// bKash callback GET: ?paymentID=...&status=success|failure|cancel
const bkashCallback = catchAsync(async (req: Request, res: Response) => {
  const bkashPaymentID =
    typeof req.query.paymentID === "string" ? req.query.paymentID : "";
  const callbackStatus =
    typeof req.query.status === "string" ? req.query.status.toLowerCase() : "";
  if (!bkashPaymentID) {
    redirectToOrder(res, undefined, "failed");
    return;
  }
  try {
    const { orderId, paid } = await paymentService.handleBkashCallback(
      bkashPaymentID,
      callbackStatus,
    );
    redirectToOrder(
      res,
      orderId,
      paid ? "success" : callbackStatus === "cancel" ? "cancelled" : "failed",
    );
  } catch (error) {
    logPaymentError("bkash callback failed", error, { bkashPaymentID });
    redirectToOrder(res, undefined, "failed");
  }
});

// Admin refund — Stripe/bKash original method e ferot
const refundOrder = catchAsync(async (req: Request, res: Response) => {
  const orderId = requireOrderId(req);
  const reason =
    typeof (req.body as { reason?: unknown })?.reason === "string"
      ? ((req.body as { reason: string }).reason.trim() || undefined)
      : undefined;
  const result = await paymentService.refundOrderPayment(orderId, reason);
  res.status(status.OK).json({
    success: true,
    message: "Refund processed",
    data: result,
  });
});

export const paymentController = {
  createStripeCheckout,
  stripeWebhook,
  createBkashPayment,
  bkashCallback,
  refundOrder,
};
