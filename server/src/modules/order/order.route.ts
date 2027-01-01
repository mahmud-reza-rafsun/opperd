import { Router } from "express";
import { Role } from "@prisma/client";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { validateRequest } from "../../shared/middlewares/validateRequest";
import { paymentLimiter } from "../../config/rateLimit";
import { orderValidation } from "../../zod/order.validation";
import { orderController } from "./order.controller";

const router = Router();

const allRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER] as const;
const adminRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN] as const;

router.post(
  "/",
  checkAuth(...allRoles),
  paymentLimiter,
  validateRequest(orderValidation.createOrderSchema),
  orderController.createOrder,
);
router.get("/my", checkAuth(...allRoles), orderController.getMyOrders);
router.get("/blocked-phones", checkAuth(...adminRoles), orderController.listBlockedPhones);
router.post("/blocked-phones", checkAuth(...adminRoles), orderController.blockPhone);
router.delete("/blocked-phones/:phone", checkAuth(...adminRoles), orderController.unblockPhone);
router.get("/", checkAuth(...adminRoles), orderController.getAllOrders);
router.get("/:id", checkAuth(...allRoles), orderController.getOrderById);
router.patch(
  "/:id/status",
  checkAuth(...adminRoles),
  validateRequest(orderValidation.updateOrderStatusSchema),
  orderController.updateOrderStatus,
);

export const orderRoutes = router;
