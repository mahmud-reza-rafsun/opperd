import { z } from "zod";
import { CouponType, FestivalTheme } from "@prisma/client";

const couponFields = {
  code: z
    .string()
    .trim()
    .min(3, "Coupon code must be at least 3 characters")
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/, "Code can only contain letters, numbers, - and _"),
  type: z.nativeEnum(CouponType),
  value: z.number().positive("Value must be greater than 0"),
  minOrder: z.number().min(0).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional(),
};

const checkPercent = (body: { type?: CouponType; value?: number }, ctx: z.RefinementCtx) => {
  if (body.type === CouponType.PERCENT && body.value !== undefined && body.value > 100) {
    ctx.addIssue({ code: "custom", path: ["value"], message: "Percent value cannot exceed 100" });
  }
};

const createCouponSchema = z.object({
  body: z.object(couponFields).superRefine(checkPercent),
});

const updateCouponSchema = z.object({
  body: z
    .object({
      type: couponFields.type.optional(),
      value: couponFields.value.optional(),
      minOrder: couponFields.minOrder,
      expiresAt: couponFields.expiresAt,
      usageLimit: couponFields.usageLimit,
      isActive: couponFields.isActive,
    })
    .superRefine(checkPercent),
});

const validateCouponSchema = z.object({
  body: z.object({
    code: z.string().trim().min(1, "Coupon code is required"),
    subtotal: z.number().min(0, "Subtotal cannot be negative"),
  }),
});

const updateThemeSchema = z.object({
  body: z.object({
    festivalTheme: z.nativeEnum(FestivalTheme),
    bannerText: z.string().trim().max(200).nullable().optional(),
  }),
});

export const couponValidation = {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
  updateThemeSchema,
};
