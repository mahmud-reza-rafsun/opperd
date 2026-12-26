import { z } from "zod";
import { OrderStatus, PaymentMethod } from "@prisma/client";

const createOrderSchema = z.object({
  body: z
    .object({
      items: z
        .array(
          z.object({
            productId: z.string().min(1, "productId is required"),
            quantity: z.number().int().min(1).max(1, "Each listing is a single unit, quantity must be 1").default(1),
          }),
        )
        .min(1, "At least one item is required")
        .max(50, "Too many items in one order"),
      // Flat shipping fields (frontend ei shape pathay)
      shippingName: z.string().min(2).optional(),
      shippingPhone: z.string().min(6).optional(),
      shippingAddress: z.string().min(5).optional(),
      shippingCity: z.string().min(2).optional(),
      shippingCountry: z.string().optional(),
      shippingPostalCode: z.string().optional(),
      // Nested shape-o accept kori: { shipping: { name, phone, ... } }
      shipping: z
        .object({
          name: z.string().min(2).optional(),
          phone: z.string().min(6).optional(),
          address: z.string().min(5).optional(),
          city: z.string().min(2).optional(),
          country: z.string().optional(),
          postalCode: z.string().optional(),
        })
        .optional(),
      paymentMethod: z.nativeEnum(PaymentMethod).optional(),
      note: z.string().max(500).optional(),
      couponCode: z.string().trim().min(1).max(40).optional(),
      buyerCountryCode: z.string().trim().length(2).optional(),
    })
    .superRefine((body, ctx) => {
      const name = body.shippingName ?? body.shipping?.name;
      const phone = body.shippingPhone ?? body.shipping?.phone;
      const address = body.shippingAddress ?? body.shipping?.address;
      const city = body.shippingCity ?? body.shipping?.city;
      if (!name) ctx.addIssue({ code: "custom", path: ["shippingName"], message: "Shipping name is required" });
      if (!phone) ctx.addIssue({ code: "custom", path: ["shippingPhone"], message: "Shipping phone is required" });
      if (!address) ctx.addIssue({ code: "custom", path: ["shippingAddress"], message: "Shipping address is required" });
      if (!city) ctx.addIssue({ code: "custom", path: ["shippingCity"], message: "Shipping city is required" });

      const ids = body.items.map((item) => item.productId);
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({ code: "custom", path: ["items"], message: "Duplicate product in order items" });
      }
    }),
});

const updateOrderStatusSchema = z.object({
  body: z.object({
    status: z.nativeEnum(OrderStatus),
    trackingNumber: z.string().min(1).max(100).optional(),
  }),
});

export const orderValidation = {
  createOrderSchema,
  updateOrderStatusSchema,
};
