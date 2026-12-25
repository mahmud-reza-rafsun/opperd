import status from "http-status";
import { Coupon, CouponType, Prisma } from "@prisma/client";
import { prisma } from "../../database/prisma";
import { AppError } from "../../shared/errors/appError";
import { notifyAllUsers } from "../notification/notification.service";

export interface ICouponPayload {
  code: string;
  type: CouponType;
  value: number;
  minOrder?: number;
  expiresAt?: string | null;
  usageLimit?: number | null;
  isActive?: boolean;
}

const normalizeCode = (code: string) => code.trim().toUpperCase();

/** Discount hishab sob server-side; subtotal-er beshi discount hobe na. */
export const calculateDiscount = (
  coupon: Pick<Coupon, "type" | "value">,
  subtotal: Prisma.Decimal | number,
) => {
  const sub = new Prisma.Decimal(subtotal);
  const raw =
    coupon.type === CouponType.PERCENT
      ? sub.mul(coupon.value).div(100)
      : new Prisma.Decimal(coupon.value);
  return Prisma.Decimal.min(raw, sub).toDecimalPlaces(
    2,
    Prisma.Decimal.ROUND_HALF_UP,
  );
};

/** Coupon usable kina check; na hole clear error (fake success na). */
const assertUsable = (coupon: Coupon | null, subtotal: Prisma.Decimal) => {
  if (!coupon) throw new AppError(status.NOT_FOUND, "Coupon code not found");
  if (!coupon.isActive)
    throw new AppError(status.BAD_REQUEST, "This coupon is not active");
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now())
    throw new AppError(status.BAD_REQUEST, "This coupon has expired");
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
    throw new AppError(status.BAD_REQUEST, "This coupon usage limit is reached");
  if (subtotal.lessThan(coupon.minOrder))
    throw new AppError(
      status.BAD_REQUEST,
      `This coupon needs a minimum order of ${coupon.minOrder.toString()}`,
    );
  return coupon;
};

/** Checkout-e apply korar age validate: discount shoho hishab ferot dey. */
const validateCoupon = async (code: string, subtotal: number) => {
  const sub = new Prisma.Decimal(subtotal).toDecimalPlaces(2);
  const coupon = await prisma.coupon.findUnique({
    where: { code: normalizeCode(code) },
  });
  assertUsable(coupon, sub);
  const discountAmount = calculateDiscount(coupon!, sub);
  return {
    code: coupon!.code,
    type: coupon!.type,
    value: Number(coupon!.value),
    subtotal: Number(sub),
    discountAmount: Number(discountAmount),
    totalAfterDiscount: Number(sub.minus(discountAmount)),
  };
};

/**
 * Order create-er transaction-er vitore call hoy: coupon abar validate
 * kore usedCount baray (limit thakle conditional update, race-safe).
 * Discount amount ferot dey.
 */
export const applyCouponInTransaction = async (
  tx: Prisma.TransactionClient,
  code: string,
  subtotal: Prisma.Decimal,
) => {
  const coupon = await tx.coupon.findUnique({
    where: { code: normalizeCode(code) },
  });
  assertUsable(coupon, subtotal);

  const claimed = await tx.coupon.updateMany({
    where: {
      id: coupon!.id,
      isActive: true,
      ...(coupon!.usageLimit !== null
        ? { usedCount: { lt: coupon!.usageLimit } }
        : {}),
    },
    data: { usedCount: { increment: 1 } },
  });
  if (claimed.count !== 1) {
    throw new AppError(status.CONFLICT, "This coupon usage limit is reached");
  }
  return {
    code: coupon!.code,
    discountAmount: calculateDiscount(coupon!, subtotal),
  };
};

// --- Admin CRUD ---
const listCoupons = () =>
  prisma.coupon.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

const createCoupon = async (payload: ICouponPayload) => {
  const code = normalizeCode(payload.code);
  const existing = await prisma.coupon.findUnique({ where: { code } });
  if (existing)
    throw new AppError(status.CONFLICT, "A coupon with this code already exists");
  const coupon = await prisma.coupon.create({
    data: {
      code,
      type: payload.type,
      value: payload.value,
      minOrder: payload.minOrder ?? 0,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
      usageLimit: payload.usageLimit ?? null,
      isActive: payload.isActive ?? true,
    },
  });
  if (coupon.isActive) {
    await notifyAllUsers(
      {
        type: "COUPON_CREATED",
        title: "New coupon available",
        message: `Use code ${coupon.code} at checkout to get your discount.`,
        link: "/products",
        dedupeKey: `coupon:${coupon.id}:created`,
      },
      { promotionsOnly: true },
    );
  }
  return coupon;
};

const updateCoupon = async (id: string, payload: Partial<ICouponPayload>) => {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) throw new AppError(status.NOT_FOUND, "Coupon not found");
  return prisma.coupon.update({
    where: { id },
    data: {
      ...(payload.type ? { type: payload.type } : {}),
      ...(payload.value !== undefined ? { value: payload.value } : {}),
      ...(payload.minOrder !== undefined ? { minOrder: payload.minOrder } : {}),
      ...(payload.expiresAt !== undefined
        ? { expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null }
        : {}),
      ...(payload.usageLimit !== undefined
        ? { usageLimit: payload.usageLimit }
        : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    },
  });
};

const deleteCoupon = async (id: string) => {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) throw new AppError(status.NOT_FOUND, "Coupon not found");
  await prisma.coupon.delete({ where: { id } });
  return { id };
};

export const couponService = {
  validateCoupon,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  calculateDiscount,
  applyCouponInTransaction,
};
