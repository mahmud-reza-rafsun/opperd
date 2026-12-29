import { z } from "zod";
import { ProductStatus, Role } from "@prisma/client";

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

const updateUserRoleSchema = z.object({
  body: z.object({
    role: z.enum([Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER]),
  }),
});

export const dashboardValidation = {
  approveProductSchema,
  updateUserRoleSchema,
};
