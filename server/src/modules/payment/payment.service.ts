import { randomBytes } from "crypto";
import status from "http-status";
import type Stripe from "stripe";
import { PaymentMethod } from "@prisma/client";
import { prisma } from "../../database/prisma";
import { markOrderPaid } from "../order/order.service";
import { notifyAdmins, notifyUsers } from "../notification/notification.service";
import { AppError } from "../../shared/errors/appError";
import {
  backendUrl,
  frontendUrl,
  getBkashConfig,
  getStripe,
  logPaymentError,
  logPaymentInfo,
} from "./payment.config";
import { buyerCurrencyForCountry, convertCharge } from "./currency";

// ---------------------------------------------------------------------------
// Order schema ekhon ache; gateway success-e order module-er markOrderPaid()
// call hoy (order PAID + product SOLD + seller earning/commission).
// PaymentStatus enum e PAID nai, COMPLETED ache — paid mane COMPLETED.
// ---------------------------------------------------------------------------

interface OrderLike {
  id: string;
  totalAmount?: unknown;
  total?: unknown;
  amount?: unknown;
  buyerId?: string;
  userId?: string;
  customerId?: string;
  status?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  currency?: string;
  buyerCountry?: string | null;
  chargedAmount?: unknown;
  chargedCurrency?: string | null;
  shippingName?: string;
  shippingPhone?: string;
  shippingAddress?: string;
  shippingCity?: string;
  shippingPostalCode?: string;
}

interface PaymentLike {
  id: string;
  buyerId: string;
  orderId?: string | null;
  amount: unknown;
  currency: string;
  status: string;
  method: string;
  transactionId?: string | null;
  gatewayResponse?: Record<string, unknown> | null;
}

interface PaymentDb {
  order: {
    findUnique: (args: { where: { id: string } }) => Promise<OrderLike | null>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<OrderLike>;
  };
  payment: {
    create: (args: { data: Record<string, unknown> }) => Promise<PaymentLike>;
    findUnique: (args: {
      where: { id?: string; transactionId?: string };
    }) => Promise<PaymentLike | null>;
    findFirst: (args: {
      where: Record<string, unknown>;
      orderBy?: Record<string, string>;
    }) => Promise<PaymentLike | null>;
    update: (args: {
      where: { id: string };
      data: Record<string, unknown>;
    }) => Promise<PaymentLike>;
  };
}

const db = prisma as unknown as PaymentDb;

// Stripe zero-decimal currency — egulote amount * 100 kora jay na.
const ZERO_DECIMAL = new Set(["JPY", "KRW", "VND", "CLP", "ISK", "UGX"]);

const orderTotal = (order: OrderLike): number =>
  Number(order.totalAmount ?? order.total ?? order.amount ?? NaN);

const orderBuyerId = (order: OrderLike): string | undefined =>
  order.buyerId ?? order.userId ?? order.customerId;

const getPayableOrder = async (
  orderId: string,
  buyerId: string,
  buyerCountryCode?: string,
): Promise<{ order: OrderLike; total: number; currency: string }> => {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) throw new AppError(status.NOT_FOUND, "Order not found");

  const ownerId = orderBuyerId(order);
  if (ownerId && ownerId !== buyerId) {
    throw new AppError(status.FORBIDDEN, "This order does not belong to you");
  }
  if (order.status === "CANCELLED") {
    throw new AppError(status.CONFLICT, "Cancelled order cannot be paid");
  }
  if (order.paymentStatus === "PAID" || order.status === "PAID") {
    throw new AppError(status.CONFLICT, "Order is already paid");
  }

  const total = orderTotal(order);
  if (!Number.isFinite(total) || total <= 0) {
    throw new AppError(status.BAD_REQUEST, "Order total is invalid");
  }

  // Idempotency guard: ek order er COMPLETED payment thakle abar charge na.
  const completed = await db.payment.findFirst({
    where: { orderId, status: "COMPLETED" },
  });
  if (completed) {
    throw new AppError(status.CONFLICT, "Order is already paid");
  }

  // Charge = buyer-country converted amount (order-e lock kora).
  // Purono order-e lock na thakle ekhon buyer desh diye convert
  // kore lock kore dei, jate retry-teo sothik gateway khole.
  if (order.chargedAmount != null && order.chargedCurrency) {
    return {
      order,
      total: Number(order.chargedAmount),
      currency: order.chargedCurrency.toUpperCase(),
    };
  }
  const buyerCurrency =
    buyerCurrencyForCountry(buyerCountryCode) ??
    buyerCurrencyForCountry(order.buyerCountry) ??
    (order.currency || "BDT").toUpperCase();
  const charge = await convertCharge(
    total,
    (order.currency || "BDT").toUpperCase(),
    buyerCurrency,
  );
  await db.order.update({
    where: { id: orderId },
    data: {
      buyerCountry: buyerCountryCode?.toUpperCase() ?? order.buyerCountry ?? null,
      chargedAmount: charge.amount,
      chargedCurrency: charge.currency,
      exchangeRate: charge.rate,
      paymentMethod: charge.currency === "BDT" ? "BKASH" : "STRIPE",
    },
  });
  return { order, total: charge.amount, currency: charge.currency };
};

const createPendingPayment = async (args: {
  orderId: string;
  buyerId: string;
  amount: number;
  currency: string;
  method: string;
  transactionId?: string;
}): Promise<PaymentLike> =>
  db.payment.create({
    data: {
      buyerId: args.buyerId,
      orderId: args.orderId,
      amount: args.amount,
      currency: args.currency.toUpperCase(),
      status: "PENDING",
      method: args.method,
      type: "PRODUCT_PURCHASE",
      ...(args.transactionId ? { transactionId: args.transactionId } : {}),
    },
  });

const updatePayment = async (
  payment: PaymentLike,
  data: Record<string, unknown>,
  gatewayPatch?: Record<string, unknown>,
): Promise<PaymentLike> =>
  db.payment.update({
    where: { id: payment.id },
    data: {
      ...data,
      ...(gatewayPatch
        ? {
            gatewayResponse: {
              ...(payment.gatewayResponse ?? {}),
              ...gatewayPatch,
            },
          }
        : {}),
    },
  });

const PAYMENT_METHODS = new Set<string>(Object.values(PaymentMethod));

// Gateway success -> order module: order PAID, product SOLD, seller
// earning/commission. markOrderPaid nijei idempotent (ek-i transaction-e
// duplicate payment/earning hobe na), tai duplicate callback-eo eta call
// kore partial failure heal kora jay.
const syncOrderPaid = async (
  payment: PaymentLike,
  gatewayPatch: Record<string, unknown>,
  extraData: Record<string, unknown> = {},
): Promise<void> => {
  const orderId = payment.orderId;
  if (!orderId) return;
  const method =
    typeof extraData.method === "string" && PAYMENT_METHODS.has(extraData.method)
      ? (extraData.method as PaymentMethod)
      : PAYMENT_METHODS.has(payment.method)
        ? (payment.method as PaymentMethod)
        : undefined;
  const transactionId =
    typeof extraData.transactionId === "string"
      ? extraData.transactionId
      : payment.transactionId ?? undefined;
  try {
    await markOrderPaid(orderId, {
      method,
      transactionId,
      gatewayResponse: {
        ...(payment.gatewayResponse ?? {}),
        ...gatewayPatch,
      },
      amount: Number(payment.amount),
      currency: payment.currency.toUpperCase(),
    });
  } catch (error) {
    // Payment COMPLETED hoye geche; order sync fail hole log thakbe ebong
    // porer duplicate callback-e syncOrderPaid abar try hobe.
    logPaymentError("markOrderPaid failed", error, {
      orderId,
      paymentId: payment.id,
    });
  }
};

// Idempotent: payment already COMPLETED hole abar charge/update hobe na
// (webhook/IPN duplicate), shudhu order sync heal try hobe.
const markPaymentPaid = async (
  payment: PaymentLike,
  gatewayPatch: Record<string, unknown>,
  extraData: Record<string, unknown> = {},
): Promise<{ alreadyPaid: boolean }> => {
  if (payment.status === "COMPLETED") {
    logPaymentInfo("duplicate paid callback ignored", {
      paymentId: payment.id,
      transactionId: payment.transactionId,
    });
    await syncOrderPaid(payment, gatewayPatch, extraData);
    return { alreadyPaid: true };
  }

  await updatePayment(
    payment,
    { status: "COMPLETED", ...extraData },
    { ...gatewayPatch, paidAt: new Date().toISOString() },
  );

  await syncOrderPaid(payment, gatewayPatch, extraData);
  return { alreadyPaid: false };
};


// Payment fail/cancel/refund -> buyer-er bell notification.
// dedupeKey payment id diye, tai duplicate webhook-e dubar asbe na.
const notifyPayment = async (
  payment: PaymentLike,
  event: "FAILED" | "CANCELLED" | "REFUNDED",
) => {
  const text = {
    FAILED: ["Payment failed", "Your payment could not be completed. You can try again from your order."],
    CANCELLED: ["Payment cancelled", "Your payment was cancelled. You can try again from your order."],
    REFUNDED: ["Payment refunded", "Your payment has been refunded to your original payment method."],
  }[event];
  await notifyUsers([
    {
      userId: payment.buyerId,
      type: `PAYMENT_${event}`,
      title: text[0],
      message: text[1],
      link: payment.orderId ? `/orders/${payment.orderId}` : "/orders",
      dedupeKey: `payment:${payment.id}:${event.toLowerCase()}`,
    },
  ]);
  await notifyAdmins({
    type: `PAYMENT_${event}`,
    title: text[0],
    message: `A customer payment was ${event.toLowerCase()}.`,
    link: "/manage-orders",
    dedupeKey: `payment:${payment.id}:${event.toLowerCase()}`,
  });
};

const markPaymentStatus = async (
  payment: PaymentLike,
  nextStatus: "FAILED" | "CANCELLED",
  gatewayPatch: Record<string, unknown>,
): Promise<void> => {
  // COMPLETED payment kokhono fail/cancel diye overwrite na (late callback).
  if (payment.status === "COMPLETED") return;
  await updatePayment(payment, { status: nextStatus }, gatewayPatch);
  await notifyPayment(payment, nextStatus);
};

// ---------------------------------------------------------------------------
// Stripe
// ---------------------------------------------------------------------------

export interface BuyerInfo {
  id: string;
  name?: string;
  email?: string;
  countryCode?: string;
}

const createStripeCheckout = async (
  orderId: string,
  buyer: BuyerInfo,
): Promise<{ url: string; paymentId: string }> => {
  const stripe = getStripe(); // env na thakle 503
  const { total, currency } = await getPayableOrder(orderId, buyer.id, buyer.countryCode);

  if (currency === "BDT") {
    // BD buyer-er charge BDT — Stripe BDT ney na, bKash-i gateway.
    throw new AppError(
      status.BAD_REQUEST,
      "Please pay with bKash for Bangladesh (BDT) payment",
    );
  }

  const payment = await createPendingPayment({
    orderId,
    buyerId: buyer.id,
    amount: total,
    currency,
    method: "STRIPE",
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
            unit_amount: ZERO_DECIMAL.has(currency)
              ? Math.round(total)
              : Math.round(total * 100),
            product_data: { name: `Opperd order ${orderId}` },
          },
        },
      ],
      metadata: { orderId, paymentId: payment.id, buyerId: buyer.id },
      success_url: `${frontendUrl()}/orders/${encodeURIComponent(orderId)}?payment=success`,
      cancel_url: `${frontendUrl()}/orders/${encodeURIComponent(orderId)}?payment=cancelled`,
    });

    if (!session.url) throw new Error("Stripe did not return a checkout URL");

    await updatePayment(
      payment,
      { transactionId: session.id },
      { gateway: "STRIPE", stripeSessionId: session.id },
    );
    return { url: session.url, paymentId: payment.id };
  } catch (error) {
    await markPaymentStatus(payment, "FAILED", { gateway: "STRIPE" }).catch(
      () => undefined,
    );
    logPaymentError("stripe checkout session create failed", error, {
      orderId,
      paymentId: payment.id,
    });
    if (error instanceof AppError) throw error;
    throw new AppError(
      status.BAD_GATEWAY,
      "Could not create Stripe checkout session",
    );
  }
};

const findPaymentForStripeSession = async (
  session: Stripe.Checkout.Session,
): Promise<PaymentLike | null> => {
  const paymentId = session.metadata?.paymentId;
  if (paymentId) {
    const byId = await db.payment.findUnique({ where: { id: paymentId } });
    if (byId) return byId;
  }
  const byTransaction = await db.payment.findUnique({
    where: { transactionId: session.id },
  });
  if (byTransaction) return byTransaction;

  const orderId = session.metadata?.orderId || session.client_reference_id;
  if (orderId) {
    return db.payment.findFirst({
      where: { orderId, method: "STRIPE", status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
  }
  return null;
};

const handleStripeEvent = async (event: Stripe.Event): Promise<void> => {
  const paidEvents = new Set([
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
  ]);

  if (paidEvents.has(event.type)) {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status !== "paid") {
      logPaymentInfo("stripe session not paid yet", {
        eventType: event.type,
        sessionId: session.id,
        paymentStatus: session.payment_status,
      });
      return;
    }
    const payment = await findPaymentForStripeSession(session);
    if (!payment) {
      logPaymentError("stripe webhook: payment record not found", new Error(event.type), {
        sessionId: session.id,
        eventId: event.id,
      });
      return;
    }

    // Amount verify — mismatch hole paid mark na, log kore rekhe dao.
    const currency = (session.currency || "").toUpperCase();
    const expectedMinor = ZERO_DECIMAL.has(currency)
      ? Math.round(Number(payment.amount))
      : Math.round(Number(payment.amount) * 100);
    if (currency && currency !== payment.currency.toUpperCase()) {
      logPaymentError(
        "stripe webhook currency mismatch",
        new Error(`expected ${payment.currency}, got ${currency}`),
        { paymentId: payment.id, sessionId: session.id },
      );
      return;
    }
    if (session.amount_total !== null && session.amount_total !== expectedMinor) {
      logPaymentError(
        "stripe webhook amount mismatch",
        new Error(`expected ${expectedMinor}, got ${session.amount_total}`),
        { paymentId: payment.id, sessionId: session.id, currency },
      );
      return;
    }

    await markPaymentPaid(
      payment,
      {
        gateway: "STRIPE",
        stripeEventId: event.id,
        stripeSessionId: session.id,
        stripePaymentIntentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id,
      },
      payment.transactionId ? {} : { transactionId: session.id },
    );
    return;
  }

  if (
    event.type === "checkout.session.async_payment_failed" ||
    event.type === "checkout.session.expired"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;
    const payment = await findPaymentForStripeSession(session);
    if (payment) {
      await markPaymentStatus(
        payment,
        event.type === "checkout.session.expired" ? "CANCELLED" : "FAILED",
        { gateway: "STRIPE", stripeEventId: event.id, stripeSessionId: session.id },
      );
    }
    return;
  }

  if (event.type === "payment_intent.payment_failed") {
    const intent = event.data.object as Stripe.PaymentIntent;
    const paymentId = intent.metadata?.paymentId;
    const payment = paymentId
      ? await db.payment.findUnique({ where: { id: paymentId } })
      : null;
    if (payment) {
      await markPaymentStatus(payment, "FAILED", {
        gateway: "STRIPE",
        stripeEventId: event.id,
        stripePaymentIntentId: intent.id,
      });
    }
    return;
  }

  // Dashboard theke refund holeo payment REFUNDED sync hobe.
  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    const intentId =
      typeof charge.payment_intent === "string"
        ? charge.payment_intent
        : charge.payment_intent?.id;
    const payment = intentId
      ? await db.payment.findFirst({
          where: { method: "STRIPE", status: "COMPLETED" },
          orderBy: { createdAt: "desc" },
        })
      : null;
    // Sothik payment na mille vul kore onner ta refund mark na — gatewayResponse
    // e paymentIntentId miliye tobei mark kori.
    if (
      payment &&
      (payment.gatewayResponse as Record<string, unknown> | null)
        ?.stripePaymentIntentId === intentId
    ) {
      await updatePayment(
        payment,
        { status: "REFUNDED", refundedAt: new Date() },
        { gateway: "STRIPE", stripeEventId: event.id, refundedVia: "webhook" },
      );
      await notifyPayment(payment, "REFUNDED");
    } else {
      logPaymentInfo("stripe charge.refunded: matching payment not found", {
        eventId: event.id,
      });
    }
    return;
  }

  logPaymentInfo("stripe webhook event ignored", { eventType: event.type });
};

// ---------------------------------------------------------------------------
// bKash direct merchant (tokenized checkout)
// Flow: grant token -> create payment -> user bKash page e PIN/OTP ->
// callbackURL e GET ?paymentID=&status=success|failure|cancel ->
// success hole execute -> verify amount/trxID -> PAID.
// Cancel/fail hole payment CANCELLED/FAILED, order PENDING thake, retry chole.
// ---------------------------------------------------------------------------

interface BkashResponse {
  statusCode?: string;
  statusMessage?: string;
  id_token?: string;
  paymentID?: string;
  bkashURL?: string;
  trxID?: string;
  transactionStatus?: string;
  amount?: string;
  currency?: string;
  merchantInvoiceNumber?: string;
  refundTrxID?: string;
}

let bkashTokenCache: { token: string; expiresAt: number } | null = null;

const bkashGrantToken = async (): Promise<string> => {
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
      password: config.password,
    },
    body: JSON.stringify({ app_key: config.appKey, app_secret: config.appSecret }),
  });
  const data = (await response.json().catch(() => null)) as BkashResponse | null;
  if (!response.ok || !data?.id_token) {
    throw new AppError(
      status.BAD_GATEWAY,
      `bKash token grant failed: ${data?.statusMessage || `HTTP ${response.status}`}`,
    );
  }
  // Token ~1 hour valid; 50 minute cache.
  bkashTokenCache = { token: data.id_token, expiresAt: Date.now() + 50 * 60 * 1000 };
  return data.id_token;
};

const bkashPost = async (
  path: string,
  body: Record<string, unknown>,
): Promise<BkashResponse> => {
  const config = getBkashConfig();
  const token = await bkashGrantToken();
  const response = await fetch(`${config.baseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: token,
      "X-APP-Key": config.appKey,
    },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => null)) as BkashResponse | null;
  if (!data) {
    throw new AppError(status.BAD_GATEWAY, `bKash request failed: HTTP ${response.status}`);
  }
  return data;
};

const createBkashPayment = async (
  orderId: string,
  buyer: BuyerInfo,
): Promise<{ gatewayUrl: string; paymentId: string }> => {
  getBkashConfig(); // env na thakle agei clear 503
  const { order, total, currency } = await getPayableOrder(orderId, buyer.id, buyer.countryCode);

  if (currency !== "BDT") {
    throw new AppError(
      status.BAD_REQUEST,
      "bKash is for Bangladesh (BDT) payment, please pay with Stripe",
    );
  }
  if (total < 1) {
    throw new AppError(status.BAD_REQUEST, "bKash payment amount is too small");
  }

  const invoiceNumber = `OPP${Date.now()}${randomBytes(3).toString("hex").toUpperCase()}`;
  const payment = await createPendingPayment({
    orderId,
    buyerId: buyer.id,
    amount: total,
    currency: "BDT",
    method: "BKASH",
    transactionId: invoiceNumber,
  });

  try {
    const data = await bkashPost("/tokenized/checkout/create", {
      mode: "0011",
      payerReference: order.shippingPhone || buyer.id,
      callbackURL: `${backendUrl()}/api/v1/payments/bkash/callback`,
      amount: total.toFixed(2),
      currency: "BDT",
      intent: "sale",
      merchantInvoiceNumber: invoiceNumber,
    });
    if (data.statusCode !== "0000" || !data.bkashURL || !data.paymentID) {
      throw new Error(`bKash create failed: ${data.statusMessage || data.statusCode}`);
    }
    await updatePayment(payment, {}, {
      gateway: "BKASH",
      bkashPaymentID: data.paymentID,
      merchantInvoiceNumber: invoiceNumber,
    });
    return { gatewayUrl: data.bkashURL, paymentId: payment.id };
  } catch (error) {
    await markPaymentStatus(payment, "FAILED", { gateway: "BKASH" }).catch(
      () => undefined,
    );
    logPaymentError("bkash create failed", error, { orderId, paymentId: payment.id });
    if (error instanceof AppError && error.statusCode === status.SERVICE_UNAVAILABLE) {
      throw error;
    }
    throw new AppError(status.BAD_GATEWAY, "Could not create bKash payment");
  }
};

const findPaymentForBkash = async (
  bkashPaymentID: string,
): Promise<PaymentLike | null> => {
  // gatewayResponse JSON er bkashPaymentID diye sothik payment khuji.
  const found = await (
    prisma as unknown as {
      payment: {
        findFirst: (args: Record<string, unknown>) => Promise<PaymentLike | null>;
      };
    }
  ).payment.findFirst({
    where: {
      method: "BKASH",
      gatewayResponse: { path: ["bkashPaymentID"], equals: bkashPaymentID },
    },
    orderBy: { createdAt: "desc" },
  });
  return found;
};

// Callback: status success hole execute + verify, failure/cancel hole
// payment FAILED/CANCELLED (order PENDING-i thake, retry kora jay).
const handleBkashCallback = async (
  bkashPaymentID: string,
  callbackStatus: string,
): Promise<{ orderId?: string; paid: boolean }> => {
  getBkashConfig();
  const payment = await findPaymentForBkash(bkashPaymentID);
  if (!payment) {
    logPaymentError("bkash callback: payment record not found", new Error(callbackStatus), {
      bkashPaymentID,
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

  // Success callback ke biswas na kore execute kore verify kori.
  const data = await bkashPost("/tokenized/checkout/execute", {
    paymentID: bkashPaymentID,
  });
  const paidAmount = Number(data.amount);
  const verified =
    data.statusCode === "0000" &&
    data.transactionStatus === "Completed" &&
    Boolean(data.trxID) &&
    Number.isFinite(paidAmount) &&
    Math.abs(paidAmount - Number(payment.amount)) <= 0.01 &&
    (data.currency || "BDT").toUpperCase() === "BDT";

  if (!verified) {
    logPaymentError(
      "bkash execute verification failed",
      new Error(data.statusMessage || data.transactionStatus || "unknown"),
      { paymentId: payment.id, bkashPaymentID },
    );
    await markPaymentStatus(payment, "FAILED", {
      gateway: "BKASH",
      bkashPaymentID,
      bkashStatusMessage: data.statusMessage,
    });
    return { orderId, paid: false };
  }

  await markPaymentPaid(
    payment,
    {
      gateway: "BKASH",
      bkashPaymentID,
      bkashTrxID: data.trxID,
      merchantInvoiceNumber: data.merchantInvoiceNumber,
    },
    { method: "BKASH", transactionId: data.trxID },
  );
  return { orderId, paid: true };
};

// ---------------------------------------------------------------------------
// Refund (admin) — Stripe card ba bKash, original method ei ferot
// ---------------------------------------------------------------------------

const refundOrderPayment = async (
  orderId: string,
  reason?: string,
): Promise<{ method: string; amount: number }> => {
  const payment = await db.payment.findFirst({
    where: { orderId, status: "COMPLETED" },
    orderBy: { createdAt: "desc" },
  });
  if (!payment) {
    throw new AppError(status.NOT_FOUND, "No completed payment found for this order");
  }
  const gateway = (payment.gatewayResponse ?? {}) as Record<string, unknown>;
  const amount = Number(payment.amount);

  if (payment.method === "STRIPE") {
    const stripe = getStripe();
    let paymentIntentId =
      typeof gateway.stripePaymentIntentId === "string"
        ? gateway.stripePaymentIntentId
        : undefined;
    if (!paymentIntentId && typeof gateway.stripeSessionId === "string") {
      const session = await stripe.checkout.sessions.retrieve(gateway.stripeSessionId);
      paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id;
    }
    if (!paymentIntentId) {
      throw new AppError(status.BAD_REQUEST, "Stripe payment intent not found for refund");
    }
    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      reason: "requested_by_customer",
      metadata: { orderId, paymentId: payment.id },
    });
    await updatePayment(
      payment,
      { status: "REFUNDED", refundedAt: new Date(), refundReason: reason },
      { gateway: "STRIPE", stripeRefundId: refund.id, stripeRefundStatus: refund.status },
    );
    await notifyPayment(payment, "REFUNDED");
    return { method: "STRIPE", amount };
  }

  if (payment.method === "BKASH") {
    const bkashPaymentID =
      typeof gateway.bkashPaymentID === "string" ? gateway.bkashPaymentID : undefined;
    const trxID =
      typeof gateway.bkashTrxID === "string"
        ? gateway.bkashTrxID
        : payment.transactionId || undefined;
    if (!bkashPaymentID || !trxID) {
      throw new AppError(status.BAD_REQUEST, "bKash payment/trx ID not found for refund");
    }
    const data = await bkashPost("/tokenized/checkout/payment/refund", {
      paymentID: bkashPaymentID,
      amount: amount.toFixed(2),
      trxID,
      sku: "opperd-order",
      reason: reason || "Order refund",
    });
    if (data.statusCode !== "0000") {
      throw new AppError(
        status.BAD_GATEWAY,
        `bKash refund failed: ${data.statusMessage || data.statusCode}`,
      );
    }
    await updatePayment(
      payment,
      { status: "REFUNDED", refundedAt: new Date(), refundReason: reason },
      { gateway: "BKASH", bkashRefundTrxID: data.refundTrxID },
    );
    await notifyPayment(payment, "REFUNDED");
    return { method: "BKASH", amount };
  }

  throw new AppError(
    status.BAD_REQUEST,
    `Refund is not supported for payment method ${payment.method}`,
  );
};

export const paymentService = {
  createStripeCheckout,
  handleStripeEvent,
  createBkashPayment,
  handleBkashCallback,
  refundOrderPayment,
};
