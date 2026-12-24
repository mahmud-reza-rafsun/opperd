import { randomBytes } from "crypto";
import status from "http-status";
import type Stripe from "stripe";
import { Currency, PaymentMethod } from "@prisma/client";
import { prisma } from "../../database/prisma";
import { markOrderPaid } from "../order/order.service";
import { AppError } from "../../shared/errors/appError";
import {
  backendUrl,
  frontendUrl,
  getSslCommerzConfig,
  getStripe,
  logPaymentError,
  logPaymentInfo,
} from "./payment.config";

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

const KNOWN_CURRENCIES = new Set([
  "BDT", "USD", "GBP", "EUR", "AED", "SAR", "QAR", "KWD", "BHD", "OMR", "CAD", "AUD",
]);

// Stripe zero-decimal currency — egulote amount * 100 kora jay na.
const ZERO_DECIMAL = new Set(["JPY", "KRW", "VND", "CLP", "ISK", "UGX"]);

const orderTotal = (order: OrderLike): number =>
  Number(order.totalAmount ?? order.total ?? order.amount ?? NaN);

const orderBuyerId = (order: OrderLike): string | undefined =>
  order.buyerId ?? order.userId ?? order.customerId;

const getPayableOrder = async (
  orderId: string,
  buyerId: string,
): Promise<{ order: OrderLike; total: number }> => {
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

  return { order, total };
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
      currency: KNOWN_CURRENCIES.has(args.currency) ? args.currency : "USD",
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
      currency: KNOWN_CURRENCIES.has(payment.currency)
        ? (payment.currency as Currency)
        : undefined,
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

const markPaymentStatus = async (
  payment: PaymentLike,
  nextStatus: "FAILED" | "CANCELLED",
  gatewayPatch: Record<string, unknown>,
): Promise<void> => {
  // COMPLETED payment kokhono fail/cancel diye overwrite na (late callback).
  if (payment.status === "COMPLETED") return;
  await updatePayment(payment, { status: nextStatus }, gatewayPatch);
};

// ---------------------------------------------------------------------------
// Stripe
// ---------------------------------------------------------------------------

export interface BuyerInfo {
  id: string;
  name?: string;
  email?: string;
}

const createStripeCheckout = async (
  orderId: string,
  buyer: BuyerInfo,
): Promise<{ url: string; paymentId: string }> => {
  const stripe = getStripe(); // env na thakle 503
  const { order, total } = await getPayableOrder(orderId, buyer.id);

  const currency = (order.currency || "USD").toUpperCase();
  if (currency === "BDT") {
    // Stripe BDT charge support kore na — vul amount charge na kore clear error.
    throw new AppError(
      status.BAD_REQUEST,
      "Stripe does not support BDT orders, please pay with SSLCommerz (bKash/Nagad)",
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

  logPaymentInfo("stripe webhook event ignored", { eventType: event.type });
};

// ---------------------------------------------------------------------------
// SSLCommerz (bKash / Nagad / card — gateway page e user choose kore)
// ---------------------------------------------------------------------------

export type SslCommerzPreferredMethod = "BKASH" | "NAGAD";

const initSslCommerz = async (
  orderId: string,
  buyer: BuyerInfo,
  preferredMethod?: SslCommerzPreferredMethod,
): Promise<{ gatewayUrl: string; paymentId: string }> => {
  const config = getSslCommerzConfig(); // env na thakle 503
  const { order, total } = await getPayableOrder(orderId, buyer.id);

  // SSLCommerz ekhane BDT (bKash/Nagad) — EUR/USD order er total ke BDT
  // dhore charge kora jabe na, ogulo Stripe diye jabe.
  const currency = (order.currency || "BDT").toUpperCase();
  if (currency !== "BDT") {
    throw new AppError(
      status.BAD_REQUEST,
      "SSLCommerz (bKash/Nagad) only supports BDT orders, please pay with Stripe",
    );
  }
  // SSLCommerz er amount range 10.00–500000.00 BDT.
  if (total < 10 || total > 500000) {
    throw new AppError(
      status.BAD_REQUEST,
      "SSLCommerz payment amount must be between 10 and 500000 BDT",
    );
  }

  const tranId = `OPP${Date.now()}${randomBytes(4).toString("hex").toUpperCase()}`;

  // Init er somoy SSLCOMMERZ; IPN/success e asol method (bKash/Nagad) update hoy.
  const payment = await createPendingPayment({
    orderId,
    buyerId: buyer.id,
    amount: total,
    currency: "BDT",
    method: preferredMethod ?? "SSLCOMMERZ",
    transactionId: tranId,
  });

  const callbackBase = `${backendUrl()}/api/v1/payments/sslcommerz`;
  const params = new URLSearchParams({
    store_id: config.storeId,
    store_passwd: config.storePassword,
    total_amount: total.toFixed(2),
    currency: "BDT",
    tran_id: tranId,
    success_url: `${callbackBase}/success`,
    fail_url: `${callbackBase}/fail`,
    cancel_url: `${callbackBase}/cancel`,
    ipn_url: `${callbackBase}/ipn`,
    cus_name: order.shippingName || buyer.name || "Opperd Customer",
    cus_email: buyer.email || "customer@opperd.com",
    cus_add1: order.shippingAddress || "Bangladesh",
    cus_city: order.shippingCity || "Dhaka",
    cus_postcode: order.shippingPostalCode || "1000",
    cus_country: "Bangladesh",
    cus_phone: order.shippingPhone || "01700000000",
    shipping_method: "NO",
    product_name: `Opperd order ${orderId}`,
    product_category: "marketplace",
    product_profile: "general",
    value_a: orderId,
    value_b: payment.id,
    // Checkout e bKash/Nagad choose korle gateway page e shudhu oitai
    // dekhabe; choice na thakle SSLCommerz er sob method (card shoho).
    ...(preferredMethod
      ? { multi_card_name: preferredMethod.toLowerCase() }
      : {}),
  });

  try {
    const response = await fetch(config.sessionUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const data = (await response.json().catch(() => null)) as {
      status?: string;
      GatewayPageURL?: string;
      failedreason?: string;
      sessionkey?: string;
    } | null;

    if (!response.ok || data?.status !== "SUCCESS" || !data.GatewayPageURL) {
      throw new Error(
        `SSLCommerz session failed: ${data?.failedreason || `HTTP ${response.status}`}`,
      );
    }

    await updatePayment(payment, {}, {
      gateway: "SSLCOMMERZ",
      sslcommerzSessionKey: data.sessionkey,
      isLive: config.isLive,
    });
    return { gatewayUrl: data.GatewayPageURL, paymentId: payment.id };
  } catch (error) {
    await markPaymentStatus(payment, "FAILED", { gateway: "SSLCOMMERZ" }).catch(
      () => undefined,
    );
    logPaymentError("sslcommerz init failed", error, {
      orderId,
      paymentId: payment.id,
      tranId,
    });
    throw new AppError(
      status.BAD_GATEWAY,
      "Could not create SSLCommerz payment session",
    );
  }
};

export interface SslCommerzCallback {
  tran_id?: string;
  val_id?: string;
  status?: string;
  amount?: string;
  currency?: string;
  card_type?: string;
  bank_tran_id?: string;
  value_a?: string;
  value_b?: string;
}

const findPaymentForSslCallback = async (
  payload: SslCommerzCallback,
): Promise<PaymentLike | null> => {
  if (payload.value_b) {
    const byId = await db.payment.findUnique({ where: { id: payload.value_b } });
    if (byId) return byId;
  }
  if (payload.tran_id) {
    return db.payment.findUnique({ where: { transactionId: payload.tran_id } });
  }
  return null;
};

const methodFromCardType = (cardType?: string): string | undefined => {
  const normalized = (cardType || "").toUpperCase();
  if (normalized.includes("BKASH")) return "BKASH";
  if (normalized.includes("NAGAD")) return "NAGAD";
  return undefined; // card/bank — enum e nai, ager method thakbe
};

// SSLCommerz validation API diye verify na kore kokhono PAID mark na —
// success redirect / IPN payload keu forge korte pare.
const validateSslCommerzPayment = async (
  payload: SslCommerzCallback,
  payment: PaymentLike,
): Promise<boolean> => {
  if (!payload.val_id) return false;
  const config = getSslCommerzConfig();
  const url = new URL(config.validationUrl);
  url.searchParams.set("val_id", payload.val_id);
  url.searchParams.set("store_id", config.storeId);
  url.searchParams.set("store_passwd", config.storePassword);
  url.searchParams.set("format", "json");

  const response = await fetch(url);
  const data = (await response.json().catch(() => null)) as {
    status?: string;
    tran_id?: string;
    amount?: string;
    currency?: string;
    card_type?: string;
    bank_tran_id?: string;
    store_id?: string;
  } | null;

  if (!response.ok || !data) return false;
  if (data.store_id && data.store_id !== config.storeId) return false;
  if (data.status !== "VALID" && data.status !== "VALIDATED") return false;
  if (data.tran_id !== payment.transactionId) return false;
  if ((data.currency || "BDT").toUpperCase() !== "BDT") return false;
  const paidAmount = Number(data.amount);
  if (!Number.isFinite(paidAmount) || Math.abs(paidAmount - Number(payment.amount)) > 0.01) {
    logPaymentError(
      "sslcommerz validation amount mismatch",
      new Error(`expected ${Number(payment.amount)}, got ${data.amount}`),
      { paymentId: payment.id, tranId: payment.transactionId },
    );
    return false;
  }
  return true;
};

// IPN + success callback duitai ekhane ashe. Return: orderId + paid kina.
const handleSslCommerzPaidCallback = async (
  payload: SslCommerzCallback,
  source: "ipn" | "success",
): Promise<{ orderId?: string; paid: boolean; alreadyPaid: boolean }> => {
  const payment = await findPaymentForSslCallback(payload);
  if (!payment) {
    logPaymentError(`sslcommerz ${source}: payment record not found`, new Error(source), {
      tranId: payload.tran_id,
    });
    return { orderId: payload.value_a, paid: false, alreadyPaid: false };
  }
  const orderId = payment.orderId || payload.value_a;

  // Idempotency: already COMPLETED hole validation API o daka hobe na.
  if (payment.status === "COMPLETED") {
    logPaymentInfo(`sslcommerz ${source}: duplicate callback ignored`, {
      paymentId: payment.id,
      tranId: payment.transactionId,
    });
    await syncOrderPaid(payment, { gateway: "SSLCOMMERZ", paidVia: source });
    return { orderId, paid: true, alreadyPaid: true };
  }

  const valid = await validateSslCommerzPayment(payload, payment);
  if (!valid) {
    logPaymentError(
      `sslcommerz ${source}: validation failed`,
      new Error(`status=${payload.status ?? "unknown"}`),
      { paymentId: payment.id, tranId: payment.transactionId },
    );
    return { orderId, paid: false, alreadyPaid: false };
  }

  const method = methodFromCardType(payload.card_type);
  const { alreadyPaid } = await markPaymentPaid(
    payment,
    {
      gateway: "SSLCOMMERZ",
      sslcommerzValId: payload.val_id,
      sslcommerzBankTranId: payload.bank_tran_id,
      sslcommerzCardType: payload.card_type,
      paidVia: source,
    },
    method ? { method } : {},
  );
  return { orderId, paid: true, alreadyPaid };
};

const handleSslCommerzFailedCallback = async (
  payload: SslCommerzCallback,
  nextStatus: "FAILED" | "CANCELLED",
): Promise<{ orderId?: string }> => {
  const payment = await findPaymentForSslCallback(payload);
  if (payment) {
    await markPaymentStatus(payment, nextStatus, {
      gateway: "SSLCOMMERZ",
      sslcommerzStatus: payload.status,
    });
    return { orderId: payment.orderId || payload.value_a };
  }
  return { orderId: payload.value_a };
};

export const paymentService = {
  createStripeCheckout,
  handleStripeEvent,
  initSslCommerz,
  handleSslCommerzPaidCallback,
  handleSslCommerzFailedCallback,
};
