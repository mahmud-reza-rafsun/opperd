import { z } from "zod";
import { ProductStatus } from "@prisma/client";

const approveProductSchema = z.object({
  body: z
    .object({
      status: z
        .enum([ProductStatus.ACTIVE, ProductStatus.BANNED])
        .optional(),
    })
    .optional()
    .default({}),
});

export const dashboardValidation = {
  approveProductSchema,
};
