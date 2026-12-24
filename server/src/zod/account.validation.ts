import { z } from "zod";
import { Appearance, ProfileVisibility } from "@prisma/client";

// Username: 3-30 char, shudhu a-z 0-9 . _ (boro hater letter ele
// service lowercase kore store kore, tai ekhane A-Z-o allow).
const usernameField = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(
    /^[A-Za-z0-9._]+$/,
    "Username can only contain letters, numbers, dots and underscores",
  );

// Phone-e halka validation: +, digit, space, -, (), . — 6-20 char.
const phoneField = z
  .string()
  .trim()
  .regex(/^[+()\-.\s\d]{6,20}$/, "Enter a valid phone number");

// Clear kora jay emon text field: null ba khali string ele service
// null kore dey.
const clearableText = (max: number) =>
  z.string().trim().max(max).nullable().optional();

const updateProfileSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(1, "Name cannot be empty")
      .max(100, "Name must be at most 100 characters")
      .optional(),
    username: usernameField.nullable().optional(),
    bio: z
      .string()
      .trim()
      .max(160, "Bio must be at most 160 characters")
      .nullable()
      .optional(),
    image: clearableText(2048),
    phone: phoneField.nullable().optional(),
    countryName: clearableText(100),
    state: clearableText(100),
    city: clearableText(100),
    address: clearableText(300),
    postalCode: clearableText(20),
  }),
});

const updatePreferencesSchema = z.object({
  body: z.object({
    notifyEmail: z.boolean().optional(),
    notifyOrderUpdates: z.boolean().optional(),
    notifyPromotions: z.boolean().optional(),
    notifyMessages: z.boolean().optional(),
    profileVisibility: z.nativeEnum(ProfileVisibility).optional(),
    showEmail: z.boolean().optional(),
    showPhone: z.boolean().optional(),
    appearance: z.nativeEnum(Appearance).optional(),
    language: z
      .string()
      .trim()
      .min(2, "Language code is too short")
      .max(10, "Language code is too long")
      .regex(/^[A-Za-z-]+$/, "Enter a valid language code")
      .optional(),
  }),
});

const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(128, "New password must be at most 128 characters"),
  }),
});

// Credential account hole service password verify kore; Google-only
// account-e password lage na, tai ekhane optional.
const deactivateSchema = z.object({
  body: z
    .object({
      password: z.string().min(1).optional(),
    })
    .optional()
    .default({}),
});

const deleteAccountSchema = z.object({
  body: z.object({
    password: z.string().min(1).optional(),
    confirm: z.literal("DELETE", {
      message: 'Type DELETE to confirm account deletion',
    }),
  }),
});

const publicProfileSchema = z.object({
  params: z.object({
    username: usernameField,
  }),
});

export const accountValidation = {
  updateProfileSchema,
  updatePreferencesSchema,
  changePasswordSchema,
  deactivateSchema,
  deleteAccountSchema,
  publicProfileSchema,
};
