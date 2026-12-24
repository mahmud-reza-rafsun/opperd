import { z } from "zod";

const trackVisitSchema = z.object({
  body: z.object({
    visitorId: z.string().trim().min(8).max(64),
    path: z
      .string()
      .trim()
      .min(1)
      .max(300)
      .regex(/^\//, "Path must start with /"),
    country: z.string().trim().max(80).optional(),
    city: z.string().trim().max(80).optional(),
    device: z.enum(["mobile", "tablet", "desktop"]).optional(),
  }),
});

export const analyticsValidation = {
  trackVisitSchema,
};
