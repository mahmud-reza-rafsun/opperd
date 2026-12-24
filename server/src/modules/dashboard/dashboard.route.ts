import { Router } from "express";
import { Role } from "@prisma/client";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { validateRequest } from "../../shared/middlewares/validateRequest";
import { dashboardValidation } from "../../zod/dashboard.validation";
import { dashboardController } from "./dashboard.controller";

const router = Router();

const allRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER] as const;
const adminRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN] as const;

router.get("/customer", checkAuth(...allRoles), dashboardController.getCustomerDashboard);
router.get("/admin", checkAuth(...adminRoles), dashboardController.getAdminDashboard);
router.get("/admin/users", checkAuth(...adminRoles), dashboardController.getAdminUsers);
router.get("/admin/products", checkAuth(...adminRoles), dashboardController.getAdminProducts);
router.patch(
  "/admin/products/:id/approve",
  checkAuth(...adminRoles),
  validateRequest(dashboardValidation.approveProductSchema),
  dashboardController.approveProduct,
);

export const dashboardRoutes = router;
