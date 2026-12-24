import { z } from "zod";
import { FestivalTheme } from "@prisma/client";

// Admin site settings update. commissionPercent null dile clear hoye
// env PLATFORM_COMMISSION_PERCENT-e fire jabe.
// festivalTheme/bannerText-o ekhane neya hoy jate admin ek PUT-ei
// sob pathate pare (alada PUT /site-settings/theme-o ache).
const updateSiteSettingsSchema = z.object({
  body: z.object({
    siteName: z
      .string()
      .trim()
      .min(1, "Site name cannot be empty")
      .max(100, "Site name must be at most 100 characters")
      .optional(),
    contactEmail: z
      .string()
      .trim()
      .email("Enter a valid contact email")
      .max(254)
      .nullable()
      .optional(),
    contactPhone: z
      .string()
      .trim()
      .regex(/^[+()\-.\s\d]{6,20}$/, "Enter a valid contact phone number")
      .nullable()
      .optional(),
    commissionPercent: z
      .number()
      .min(0, "Commission percent cannot be negative")
      .max(100, "Commission percent cannot exceed 100")
      .nullable()
      .optional(),
    deliveryCharge: z
      .number()
      .min(0, "Delivery charge cannot be negative")
      .max(1000000, "Delivery charge is too large")
      .optional(),
    festivalTheme: z.nativeEnum(FestivalTheme).optional(),
    bannerText: z.string().trim().max(200).nullable().optional(),
  }),
});

export const siteSettingValidation = {
  updateSiteSettingsSchema,
};
