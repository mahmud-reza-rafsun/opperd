import status from "http-status";
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  ProductStatus,
  Role,
  SellerEarningStatus,
} from "@prisma/client";
import { prisma } from "../../database/prisma";
import { envVars } from "../../config/env";
import { AppError } from "../../shared/errors/appError";
import {
  buildPaginationMeta,
  getPagination,
} from "../../shared/utils/pagination";
import { bumpCacheVersion } from "../../config/cache";
import { PRODUCT_CACHE_NAMESPACE } from "../product/product.service";
import { applyCouponInTransaction } from "../coupon/coupon.service";
import { getOrderPricing } from "../site-setting/site-setting.service";
import { notifyAdmins, notifyUsers, type NotificationInput } from "../notification/notification.service";
import {
  buyerCurrencyForCountry,
  convertChargeTo,
  getRates,
  stripeChargeCurrency,
} from "../payment/currency";
import { riskLevelForScore, validateOrderPhone } from "./order-risk";
import {
  ICreateOrder,
  IOrderPaymentInfo,
  IUpdateOrderStatus,
} from "../../interface/order.interface";

const isAdmin = (role?: Role) =>
  role === Role.SUPER_ADMIN || role === Role.CX_ADMIN;

const orderInclude = {
  items: {
    include: {
      product: {
        select: { id: true, productTitle: true, thumbnail: true, images: true, status: true },
      },
      seller: { select: { id: true, name: true, email: true } },
    },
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
      refundedAt: true,
    },
    orderBy: { createdAt: "desc" as const },
  },
  // Tracking timeline: proti dhaper somoy
  statusHistory: {
    select: { status: true, createdAt: true },
    orderBy: { createdAt: "asc" as const },
  },
} satisfies Prisma.OrderInclude;

type OrderWithRelations = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

// Frontend-er jonno paymentStatus shoho sajano order
const serializeOrder = (order: OrderWithRelations) => ({
  ...order,
  // Real order = Paid + gateway transaction ID. Na hole tracker-e
  // "not real / unpaid" hishebei dekhabe, sales count-e asbe na.
  isRealOrder: order.payments.some(
    (p) => p.status === PaymentStatus.COMPLETED && Boolean(p.transactionId),
  ),
  transactionId:
    order.payments.find(
      (p) => p.status === PaymentStatus.COMPLETED && p.transactionId,
    )?.transactionId ?? null,
  paymentStatus: order.payments.some(
    (p) => p.status === PaymentStatus.REFUNDED,
  )
    ? "REFUNDED"
    : order.status === OrderStatus.CANCELLED
      ? "CANCELLED"
      : order.paidAt ||
          order.payments.some((p) => p.status === PaymentStatus.COMPLETED)
        ? "PAID"
        : "PENDING",
});

/**
 * Commission hishab: gross theke platform percent kata hoy.
 * Percent SiteSetting theke ashe (admin set korle), na hole
 * PLATFORM_COMMISSION_PERCENT env, default 10.
 */
export const calculateCommission = (
  grossAmount: Prisma.Decimal | number,
  commissionPercent: number = envVars.PLATFORM_COMMISSION_PERCENT,
) => {
  const gross = new Prisma.Decimal(grossAmount);
  const commissionAmount = gross
    .mul(commissionPercent)
    .div(100)
    .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
  const sellerAmount = gross.minus(commissionAmount).toDecimalPlaces(2);
  return {
    grossAmount: gross.toDecimalPlaces(2),
    commissionPercent: new Prisma.Decimal(commissionPercent),
    commissionAmount,
    sellerAmount,
  };
};


// Order event -> bell notification. dedupeKey diye duplicate callback-eo
// ek-i notification dubar hobe na. Link click-e order details page.
const orderNotifications = (
  order: { id: string; buyerId: string; items: { id: string; sellerId: string; productTitle: string }[] },
  event:
    | "placed"
    | "paid"
    | "processing"
    | "shipped"
    | "out_for_delivery"
    | "delivered"
    | "completed"
    | "cancelled",
): NotificationInput[] => {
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
    cancelled: ["Order cancelled", `Your order for ${firstTitle} was cancelled.`],
  }[event];
  const inputs: NotificationInput[] = [
    {
      userId: order.buyerId,
      type: `ORDER_${event.toUpperCase()}`,
      title: buyerText[0],
      message: buyerText[1],
      link,
      dedupeKey: `order:${order.id}:${event}:buyer`,
    },
  ];
  // Seller-o proti dhaper update pay, jate sold order-e status clear thake
  const sellerTexts: Record<typeof event, [string, (t: string) => string]> = {
    placed: ["New order received", (t: string) => `${t} has a new order.`],
    paid: ["Product sold", (t: string) => `${t} has been sold and paid for.`],
    processing: ["Order confirmed", (t: string) => `The order for ${t} is being prepared.`],
    shipped: ["Order shipped", (t: string) => `${t} has been shipped.`],
    out_for_delivery: ["Out for delivery", (t: string) => `${t} is out for delivery.`],
    delivered: ["Order delivered", (t: string) => `${t} has been delivered to the buyer.`],
    completed: ["Order completed", (t: string) => `The order for ${t} is complete.`],
    cancelled: ["Order cancelled", (t: string) => `The order for ${t} was cancelled.`],
  };
  const sellerText = sellerTexts[event];
  for (const item of order.items) {
    inputs.push({
      userId: item.sellerId,
      type:
        event === "placed"
          ? "PRODUCT_ORDERED"
          : event === "paid"
            ? "PRODUCT_SOLD"
            : `ORDER_${event.toUpperCase()}`,
      title: sellerText[0],
      message: sellerText[1](item.productTitle),
      link,
      dedupeKey: `order:${order.id}:${event}:seller:${item.id}`,
    });
  }
  return inputs;
};

const createOrder = async (
  buyerId: string,
  payload: ICreateOrder,
  meta: { ip?: string; deviceFingerprint?: string | null } = {},
) => {
  const productIds = payload.items.map((item) => item.productId);

  // Fake number ekhanei atke jabe: invalid/fake pattern hole order-i hobe na.
  const normalizedPhone = validateOrderPhone(
    payload.shippingPhone,
    payload.buyerCountryCode,
  );
  if (!normalizedPhone) {
    throw new AppError(
      status.BAD_REQUEST,
      "Please enter a valid mobile number (e.g. 01XXXXXXXXX).",
    );
  }
  const blocked = await prisma.blockedPhone.findUnique({
    where: { phone: normalizedPhone },
  });
  if (blocked) {
    throw new AppError(
      status.FORBIDDEN,
      "This phone number is blocked from placing orders. Please contact support.",
    );
  }

  // Pricing transaction-er baire pora hoy: vitore query fail korle
  // puro transaction abort hoye jeto, fallback kaj korto na.
  const pricing = await getOrderPricing();
  // Converted charge-er rate age theke gorom kori, transaction-er
  // vitore network wait na.
  await getRates();

  const order = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: productIds }, isDeleted: false },
    });

    if (products.length !== productIds.length) {
      throw new AppError(status.NOT_FOUND, "One or more products not found");
    }

    for (const product of products) {
      const wanted =
        payload.items.find((item) => item.productId === product.id)
          ?.quantity ?? 1;
      if (
        product.status !== ProductStatus.ACTIVE ||
        product.quantity < wanted
      ) {
        throw new AppError(
          status.CONFLICT,
          `"${product.productTitle}" is not available for order (status: ${product.status})`,
        );
      }
      if (product.sellerId === buyerId) {
        throw new AppError(
          status.BAD_REQUEST,
          "You cannot order your own product",
        );
      }
    }

    const currencies = new Set(products.map((p) => p.currency));
    if (currencies.size > 1) {
      throw new AppError(
        status.BAD_REQUEST,
        "All products in one order must have the same currency",
      );
    }
    const currency = products[0].currency;

    // Dam sob server-side product theke, client-er pathano dam na
    const items = payload.items.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;
      const unitPrice = new Prisma.Decimal(product.price);
      return {
        productId: product.id,
        sellerId: product.sellerId,
        productTitle: product.productTitle,
        unitPrice,
        quantity: item.quantity,
        totalPrice: unitPrice.mul(item.quantity).toDecimalPlaces(2),
      };
    });

    const subtotal = items
      .reduce((sum, item) => sum.plus(item.totalPrice), new Prisma.Decimal(0))
      .toDecimalPlaces(2);
    // Delivery charge admin site settings theke (default 0).
    // Settings na thakle/fail korle ager motoi 0.
    const shippingFee = pricing.deliveryCharge;

    // Coupon thakle server-side validate + discount, usedCount-o bare
    let couponCode: string | null = null;
    let discountAmount = new Prisma.Decimal(0);
    if (payload.couponCode) {
      const applied = await applyCouponInTransaction(
        tx,
        payload.couponCode,
        subtotal,
      );
      couponCode = applied.code;
      discountAmount = applied.discountAmount;
    }
    // Total = subtotal + delivery charge - coupon discount
    // (discount subtotal-er beshi hoy na, tai total negative hobe na)
    const totalAmount = subtotal
      .plus(shippingFee)
      .minus(discountAmount)
      .toDecimalPlaces(2);

    // Race-safe stock decrement: quantity thaklei kombe, 0 hole
    // stock out. Onno keu age kine felle count milbe na -> rollback.
    for (const item of items) {
      const decremented = await tx.product.updateMany({
        where: {
          id: item.productId,
          status: ProductStatus.ACTIVE,
          quantity: { gte: item.quantity },
        },
        data: { quantity: { decrement: item.quantity } },
      });
      if (decremented.count !== 1) {
        throw new AppError(
          status.CONFLICT,
          "One or more products just went out of stock",
        );
      }
      await tx.product.updateMany({
        where: { id: item.productId, quantity: { lte: 0 } },
        data: { quantity: 0, status: ProductStatus.OUT_OF_STOCK },
      });
    }

    // Sob option khola: buyer je method choose koreche setai.
    // bKash -> converted BDT (international bKash user-o), Stripe ->
    // buyer currency (BDT hole USD converted). Charge order-e lock.
    const buyerCurrency =
      buyerCurrencyForCountry(payload.buyerCountryCode) ?? currency;
    const paymentMethod =
      payload.paymentMethod === PaymentMethod.STRIPE
        ? PaymentMethod.STRIPE
        : payload.paymentMethod === PaymentMethod.BKASH
          ? PaymentMethod.BKASH
          : buyerCurrency === "BDT"
            ? PaymentMethod.BKASH
            : PaymentMethod.STRIPE;
    const charge = await convertChargeTo(
      Number(totalAmount),
      currency,
      paymentMethod === PaymentMethod.BKASH
        ? "BDT"
        : stripeChargeCurrency(buyerCurrency),
    );

    // Risk scoring: fake order dhorar signal gula score-e jog hoy.
    const now = Date.now();
    const hourAgo = new Date(now - 60 * 60 * 1000);
    const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const [buyer, samePhoneHour, sameBuyerDay, sameIpHour, sameDeviceDay, badHistory] =
      await Promise.all([
        tx.user.findUnique({
          where: { id: buyerId },
          select: { emailVerified: true, createdAt: true },
        }),
        tx.order.count({ where: { normalizedPhone, createdAt: { gte: hourAgo } } }),
        tx.order.count({ where: { buyerId, createdAt: { gte: dayAgo } } }),
        meta.ip
          ? tx.order.count({ where: { buyerIp: meta.ip, createdAt: { gte: hourAgo } } })
          : Promise.resolve(0),
        meta.deviceFingerprint
          ? tx.order.count({
              where: { deviceFingerprint: meta.deviceFingerprint, createdAt: { gte: dayAgo } },
            })
          : Promise.resolve(0),
        tx.order.count({
          where: {
            createdAt: { gte: monthAgo },
            OR: [
              { normalizedPhone },
              { shippingAddress: payload.shippingAddress, shippingCity: payload.shippingCity },
            ],
            status: { in: [OrderStatus.CANCELLED, OrderStatus.PENDING] },
          },
        }),
      ]);
    let riskScore = 0;
    const riskReasons: string[] = [];
    if (samePhoneHour >= 2) { riskScore += 35; riskReasons.push("Same phone placed multiple orders within 1 hour"); }
    else if (samePhoneHour === 1) { riskScore += 15; riskReasons.push("Same phone ordered again within 1 hour"); }
    if (sameBuyerDay >= 3) { riskScore += 25; riskReasons.push("Same account placed many orders within 24 hours"); }
    if (sameIpHour >= 3) { riskScore += 25; riskReasons.push("Many orders from the same IP within 1 hour"); }
    if (sameDeviceDay >= 3) { riskScore += 20; riskReasons.push("Many orders from the same device within 24 hours"); }
    if (badHistory >= 3) { riskScore += 30; riskReasons.push("Repeated cancelled/unpaid orders from this phone or address"); }
    else if (badHistory >= 1) { riskScore += 10; riskReasons.push("Previous cancelled/unpaid order from this phone or address"); }
    if (buyer && !buyer.emailVerified) { riskScore += 15; riskReasons.push("Buyer email is not verified"); }
    const accountAgeDays = buyer ? (now - buyer.createdAt.getTime()) / 86400000 : 999;
    const chargedBdt = charge.currency === "BDT" ? charge.amount : Number(totalAmount);
    if (accountAgeDays < 7 && chargedBdt >= 10000) { riskScore += 25; riskReasons.push("New account with a large order amount"); }
    riskScore = Math.min(riskScore, 100);

    return tx.order.create({
      data: {
        buyerId,
        status: OrderStatus.PENDING,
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
        statusHistory: { create: { status: OrderStatus.PENDING } },
      },
      include: orderInclude,
    });
  });

  // Notification + cache bump parallel: order hoye geche,
  // user-ke egular jonno serial-e wait na.
  await Promise.all([
    notifyUsers(orderNotifications(order, "placed")),
    notifyAdmins({
      type: "ORDER_PLACED",
      title: "New order placed",
      message: `A customer placed an order for ${order.items[0]?.productTitle ?? "a product"}.`,
      link: "/manage-orders",
      dedupeKey: `order:${order.id}:placed`,
    }),
    bumpCacheVersion(PRODUCT_CACHE_NAMESPACE),
  ]);
  return serializeOrder(order);
};

const getMyOrders = async (
  buyerId: string,
  query: Record<string, unknown> = {},
) => {
  const { page, limit, skip, take } = getPagination(query, 10);
  const where: Prisma.OrderWhereInput = { buyerId };
  if (
    typeof query.status === "string" &&
    Object.values(OrderStatus).includes(query.status as OrderStatus)
  ) {
    where.status = query.status as OrderStatus;
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    data: orders.map(serializeOrder),
    meta: buildPaginationMeta(total, page, limit),
  };
};

// Admin order list (pagination + status filter)
const getAllOrders = async (query: Record<string, unknown> = {}) => {
  const { page, limit, skip, take } = getPagination(query, 20);
  const where: Prisma.OrderWhereInput = {};
  if (
    typeof query.status === "string" &&
    Object.values(OrderStatus).includes(query.status as OrderStatus)
  ) {
    where.status = query.status as OrderStatus;
  }
  if (
    typeof query.riskLevel === "string" &&
    ["LOW", "MEDIUM", "HIGH"].includes(query.riskLevel)
  ) {
    where.riskLevel = query.riskLevel as "LOW" | "MEDIUM" | "HIGH";
  }
  if (query.realOnly === "true") {
    where.payments = {
      some: { status: PaymentStatus.COMPLETED, transactionId: { not: null } },
    };
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    data: orders.map(serializeOrder),
    meta: buildPaginationMeta(total, page, limit),
  };
};

// Admin/CX phone blacklist
const blockPhone = async (adminId: string, phone: string, reason?: string) => {
  const normalized = validateOrderPhone(phone, "BD") ?? phone.replace(/[^\d]/g, "");
  return prisma.blockedPhone.upsert({
    where: { phone: normalized },
    update: { reason, blockedById: adminId },
    create: { phone: normalized, reason, blockedById: adminId },
  });
};
const unblockPhone = async (phone: string) => {
  const normalized = validateOrderPhone(phone, "BD") ?? phone.replace(/[^\d]/g, "");
  await prisma.blockedPhone.deleteMany({ where: { phone: normalized } });
  return { phone: normalized, blocked: false };
};
const listBlockedPhones = async () =>
  prisma.blockedPhone.findMany({ orderBy: { createdAt: "desc" } });

const getOrderById = async (id: string, user: { id: string; role: Role }) => {
  const order = await prisma.order.findUnique({
    where: { id },
    include: orderInclude,
  });
  if (!order) {
    throw new AppError(status.NOT_FOUND, "Order not found");
  }

  const isBuyer = order.buyerId === user.id;
  const isSeller = order.items.some((item) => item.sellerId === user.id);
  if (!isBuyer && !isSeller && !isAdmin(user.role)) {
    throw new AppError(status.FORBIDDEN, "You cannot view this order");
  }
  return serializeOrder(order);
};

/**
 * Payment module gateway success hole eta call korbe.
 * - Order PAID kore, paidAt set kore
 * - Payment record toiri kore (orderId shoho)
 * - Product gula SOLD kore
 * - Proti item-e seller earning (gross/commission/sellerAmount) banay
 * Idempotent: ek-i order/transaction abar call hole duplicate hobe na.
 */
export const markOrderPaid = async (
  orderId: string,
  paymentInfo: IOrderPaymentInfo = {},
) => {
  // Commission percent site settings theke (na thakle env);
  // transaction-er baire pora hoy jate fallback nirapod thake.
  const pricing = await getOrderPricing();

  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) {
      throw new AppError(status.NOT_FOUND, "Order not found");
    }
    if (order.status === OrderStatus.CANCELLED) {
      throw new AppError(status.CONFLICT, "Cannot pay for a cancelled order");
    }

    // Verify charged amount/currency diye (converted), product
    // currency total diye na. Purono order-e charged na thakle total-i.
    const expectedAmount = Number(order.chargedAmount ?? order.totalAmount);
    const expectedCurrency = order.chargedCurrency ?? order.currency;
    if (
      paymentInfo.amount !== undefined &&
      Math.abs(paymentInfo.amount - expectedAmount) > 0.01
    ) {
      throw new AppError(status.CONFLICT, "Paid amount does not match order total");
    }
    if (paymentInfo.currency && paymentInfo.currency !== expectedCurrency) {
      throw new AppError(status.CONFLICT, "Paid currency does not match order currency");
    }

    // Payment module agei PENDING payment baniye gateway success-e COMPLETED
    // kore, tarpor ekhane call kore — tai ek-i transaction/order-er payment
    // thakle notun payment banano jabe na, kintu order PAID + SOLD + earning
    // tokhono ensure korte hobe (early return korle segulo bad pore jeto).
    let existingPayment = paymentInfo.transactionId
      ? await tx.payment.findUnique({
          where: { transactionId: paymentInfo.transactionId },
        })
      : null;
    if (existingPayment && existingPayment.orderId !== orderId) {
      throw new AppError(status.CONFLICT, "Transaction already used for another order");
    }
    if (!existingPayment) {
      existingPayment = await tx.payment.findFirst({
        where: { orderId, status: PaymentStatus.COMPLETED },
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
          gatewayResponse: (paymentInfo.gatewayResponse ??
            undefined) as Prisma.InputJsonValue | undefined,
        },
      });
    } else if (existingPayment.status !== PaymentStatus.COMPLETED) {
      await tx.payment.update({
        where: { id: existingPayment.id },
        data: {
          status: PaymentStatus.COMPLETED,
          ...(paymentInfo.method ? { method: paymentInfo.method } : {}),
          ...(paymentInfo.gatewayResponse
            ? {
                gatewayResponse: paymentInfo.gatewayResponse as Prisma.InputJsonValue,
              }
            : {}),
        },
      });
    }

    // SHIPPED/DELIVERED order pichiye PAID kora jabe na, shudhu paidAt heal hobe
    await tx.order.update({
      where: { id: orderId },
      data: {
        ...(order.status === OrderStatus.PENDING
          ? { status: OrderStatus.PAID }
          : {}),
        ...(order.paidAt ? {} : { paidAt: new Date() }),
        ...(paymentInfo.method ? { paymentMethod: paymentInfo.method } : {}),
      },
    });

    // Timeline-e PAID dhap ekbar-i bosbe (duplicate callback-e na)
    const paidHistory = await tx.orderStatusHistory.findFirst({
      where: { orderId, status: OrderStatus.PAID },
    });
    if (!paidHistory) {
      await tx.orderStatusHistory.create({
        data: { orderId, status: OrderStatus.PAID },
      });
    }

    // Stock order-er somoy-i komeche; paid hole status bodlabe na
    // (quantity thakle ACTIVE, 0 hole OUT_OF_STOCK). Purono RESERVED
    // order-er khetre ekhane stock komiye sold/stock-out kora hoy.
    for (const item of order.items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { status: true, quantity: true },
      });
      if (product?.status === ProductStatus.RESERVED) {
        const remaining = Math.max(0, product.quantity - item.quantity);
        await tx.product.update({
          where: { id: item.productId },
          data: {
            quantity: remaining,
            status:
              remaining <= 0
                ? ProductStatus.OUT_OF_STOCK
                : ProductStatus.ACTIVE,
          },
        });
      }
    }

    // Seller earning: orderItemId unique, tai duplicate hobe na
    for (const item of order.items) {
      const existing = await tx.sellerEarning.findUnique({
        where: { orderItemId: item.id },
      });
      if (existing) continue;

      const commission = calculateCommission(
        item.totalPrice,
        pricing.commissionPercent,
      );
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
          status: SellerEarningStatus.PENDING,
        },
      });
    }

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: orderInclude,
    });
  });

  // Notification + cache bump parallel: order hoye geche,
  // user-ke egular jonno serial-e wait na.
  await Promise.all([
    notifyUsers(orderNotifications(result, "paid")),
    notifyAdmins({
      type: "ORDER_PAID",
      title: "Order paid",
      message: `Payment received for ${result.items[0]?.productTitle ?? "an order"}.`,
      link: "/manage-orders",
      dedupeKey: `order:${result.id}:paid`,
    }),
    bumpCacheVersion(PRODUCT_CACHE_NAMESPACE),
  ]);
  return serializeOrder(result);
};

// Admin status change. Valid transition chara hobe na.
// Timeline-er proti dhap record hote hole status sequential-i egobe:
// PENDING -> PAID -> PROCESSING -> SHIPPED -> OUT_FOR_DELIVERY ->
// DELIVERED -> COMPLETED (cancel shudhu shurur dike).
const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: [OrderStatus.PAID, OrderStatus.CANCELLED],
  PAID: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  PROCESSING: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.OUT_FOR_DELIVERY],
  OUT_FOR_DELIVERY: [OrderStatus.DELIVERED],
  DELIVERED: [OrderStatus.COMPLETED],
  COMPLETED: [],
  CANCELLED: [],
};

const updateOrderStatus = async (
  id: string,
  payload: IUpdateOrderStatus,
  actorRole?: Role,
) => {
  // Cancel/refund taka ferot-er bepar: sudhu SUPER_ADMIN. CX status egiye nite parbe.
  if (
    payload.status === OrderStatus.CANCELLED &&
    actorRole !== Role.SUPER_ADMIN
  ) {
    throw new AppError(
      status.FORBIDDEN,
      "Only Super Admin can cancel or refund an order",
    );
  }
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order) {
    throw new AppError(status.NOT_FOUND, "Order not found");
  }

  if (order.status === payload.status) {
    // Tracking number update-er jonno same status allow
    if (payload.trackingNumber) {
      const updated = await prisma.order.update({
        where: { id },
        data: { trackingNumber: payload.trackingNumber },
        include: orderInclude,
      });
      return serializeOrder(updated);
    }
    throw new AppError(status.BAD_REQUEST, `Order is already ${payload.status}`);
  }

  if (!ALLOWED_TRANSITIONS[order.status].includes(payload.status)) {
    throw new AppError(
      status.BAD_REQUEST,
      `Cannot change order status from ${order.status} to ${payload.status}`,
    );
  }

  // PAID korte hole commission/payment shoho markOrderPaid diyei hobe
  if (payload.status === OrderStatus.PAID) {
    return markOrderPaid(id, { method: order.paymentMethod });
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (payload.status === OrderStatus.CANCELLED) {
      // Stock ferot: quantity bare, product abar available.
      // Purono RESERVED/SOLD order-e quantity default 1 chilo,
      // sekhane double increment na kore sudhu ACTIVE kora hoy.
      for (const item of order.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { status: true, quantity: true },
        });
        if (!product) continue;
        if (
          product.status === ProductStatus.RESERVED ||
          product.status === ProductStatus.SOLD
        ) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              quantity: Math.max(1, product.quantity),
              status: ProductStatus.ACTIVE,
            },
          });
        } else if (
          product.status === ProductStatus.ACTIVE ||
          product.status === ProductStatus.OUT_OF_STOCK
        ) {
          await tx.product.update({
            where: { id: item.productId },
            data: {
              quantity: { increment: item.quantity },
              status: ProductStatus.ACTIVE,
            },
          });
        }
      }
      await tx.sellerEarning.updateMany({
        where: { orderId: id, status: { not: SellerEarningStatus.PAID } },
        data: { status: SellerEarningStatus.CANCELLED },
      });
      // Taka neya thakle payment REFUNDED mark (gateway refund payment module-er kaj)
      await tx.payment.updateMany({
        where: { orderId: id, status: PaymentStatus.COMPLETED },
        data: { status: PaymentStatus.REFUNDED, refundedAt: new Date() },
      });
    }

    if (payload.status === OrderStatus.COMPLETED) {
      // Earning ekhon payout-er jonno available
      await tx.sellerEarning.updateMany({
        where: { orderId: id, status: SellerEarningStatus.PENDING },
        data: { status: SellerEarningStatus.AVAILABLE },
      });
    }

    await tx.orderStatusHistory.create({
      data: { orderId: id, status: payload.status },
    });

    return tx.order.update({
      where: { id },
      data: {
        status: payload.status,
        ...(payload.trackingNumber
          ? { trackingNumber: payload.trackingNumber }
          : {}),
      },
      include: orderInclude,
    });
  });

  const event = payload.status.toLowerCase() as
    | "processing"
    | "shipped"
    | "out_for_delivery"
    | "delivered"
    | "completed"
    | "cancelled";
  // Notification + cache bump parallel: order hoye geche,
  // user-ke egular jonno serial-e wait na.
  await Promise.all([
    notifyUsers(orderNotifications(updated, event)),
    notifyAdmins({
      type: `ORDER_${payload.status}`,
      title: `Order ${event.replace(/_/g, " ")}`,
      message: `Order for ${updated.items[0]?.productTitle ?? "a product"} is now ${event.replace(/_/g, " ")}.`,
      link: "/manage-orders",
      dedupeKey: `order:${updated.id}:${event}`,
    }),
    bumpCacheVersion(PRODUCT_CACHE_NAMESPACE),
  ]);
  return serializeOrder(updated);
};

export const orderService = {
  createOrder,
  blockPhone,
  unblockPhone,
  listBlockedPhones,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  markOrderPaid,
  calculateCommission,
};
