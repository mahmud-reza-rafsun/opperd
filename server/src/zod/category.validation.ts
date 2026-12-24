import { z } from "zod";

const createCategorySchema = z.object({
  body: z.object({
    name: z.string().min(2, "Category name is required").max(100),
    slug: z
      .string()
      .min(2)
      .max(100)
      .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers and dashes"),
    image: z.string().url("Image must be a valid URL"),
    parentId: z.string().min(1).optional(),
  }),
});

const updateCategorySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    slug: z
      .string()
      .min(2)
      .max(100)
      .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers and dashes")
      .optional(),
    image: z.string().url().optional(),
    parentId: z.string().min(1).nullable().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const categoryValidation = {
  createCategorySchema,
  updateCategorySchema,
};
