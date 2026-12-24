import { Request, Response } from "express";
import status from "http-status";
import { AppError } from "../../shared/errors/appError";
import { catchAsync } from "../../shared/utils/catchAsync";
import {
  frontendUrl,
  getSslCommerzConfig,
  getStripe,
  getStripeWebhookSecret,
  logPaymentError,
} from "./payment.config";
import { paymentService, SslCommerzCallback } from "./payment.service";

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

const initSslCommerz = catchAsync(async (req: Request, res: Response) => {
  getSslCommerzConfig(); // env na thakle agei clear 503
  const orderId = requireOrderId(req);
  // Checkout er bKash/Nagad choice (optional) — onno value ele 400.
  const rawMethod = (req.body as { method?: unknown } | undefined)?.method;
  const method =
    typeof rawMethod === "string" ? rawMethod.trim().toUpperCase() : undefined;
  if (method !== undefined && method !== "" && method !== "BKASH" && method !== "NAGAD") {
    throw new AppError(status.BAD_REQUEST, "method must be BKASH or NAGAD");
  }
  const { gatewayUrl, paymentId } = await paymentService.initSslCommerz(
    orderId,
    buyerOf(req),
    method === "BKASH" || method === "NAGAD" ? method : undefined,
  );
  res.status(status.OK).json({
    success: true,
    message: "SSLCommerz payment session created",
    gatewayUrl,
    data: { gatewayUrl, paymentId },
  });
});

const sslCallbackOf = (req: Request): SslCommerzCallback =>
  (req.body ?? {}) as SslCommerzCallback;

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

const sslCommerzSuccess = catchAsync(async (req: Request, res: Response) => {
  const payload = sslCallbackOf(req);
  try {
    // Success redirect ke biswas na kore validation API diye verify kora hoy;
    // fail hole IPN pore ashle paid mark hobe, ekhane failed redirect jabe.
    const { orderId, paid } = await paymentService.handleSslCommerzPaidCallback(
      payload,
      "success",
    );
    redirectToOrder(res, orderId, paid ? "success" : "failed");
  } catch (error) {
    logPaymentError("sslcommerz success callback failed", error, {
      tranId: payload.tran_id,
    });
    redirectToOrder(res, payload.value_a, "failed");
  }
});

const sslCommerzFail = catchAsync(async (req: Request, res: Response) => {
  const payload = sslCallbackOf(req);
  try {
    const { orderId } = await paymentService.handleSslCommerzFailedCallback(
      payload,
      "FAILED",
    );
    redirectToOrder(res, orderId, "failed");
  } catch (error) {
    // DB error holeo user ke frontend e ferot pathao, 500 page na.
    logPaymentError("sslcommerz fail callback failed", error, {
      tranId: payload.tran_id,
    });
    redirectToOrder(res, payload.value_a, "failed");
  }
});

const sslCommerzCancel = catchAsync(async (req: Request, res: Response) => {
  const payload = sslCallbackOf(req);
  try {
    const { orderId } = await paymentService.handleSslCommerzFailedCallback(
      payload,
      "CANCELLED",
    );
    redirectToOrder(res, orderId, "cancelled");
  } catch (error) {
    logPaymentError("sslcommerz cancel callback failed", error, {
      tranId: payload.tran_id,
    });
    redirectToOrder(res, payload.value_a, "cancelled");
  }
});

const sslCommerzIpn = catchAsync(async (req: Request, res: Response) => {
  // Env na thakle DB lookup er agei clear 503 (na hole DB error 500 hoto).
  getSslCommerzConfig();
  const payload = sslCallbackOf(req);
  if (!payload.tran_id && !payload.value_b) {
    throw new AppError(status.BAD_REQUEST, "tran_id is required");
  }
  const { paid, alreadyPaid } = await paymentService.handleSslCommerzPaidCallback(
    payload,
    "ipn",
  );
  if (!paid) {
    // Validation fail — 400 dile SSLCommerz retry korte pare, log thaklo.
    res.status(status.BAD_REQUEST).json({ success: false, message: "IPN validation failed" });
    return;
  }
  res.status(status.OK).json({ success: true, alreadyPaid });
});

export const paymentController = {
  createStripeCheckout,
  stripeWebhook,
  initSslCommerz,
  sslCommerzSuccess,
  sslCommerzFail,
  sslCommerzCancel,
  sslCommerzIpn,
};
