import { Router } from "express";
import { Role } from "@prisma/client";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { validateRequest } from "../../shared/middlewares/validateRequest";
import { couponValidation } from "../../zod/coupon.validation";
import { couponController } from "./coupon.controller";

const router = Router();

const allRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER] as const;
const adminRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN] as const;
const superAdminOnly = [Role.SUPER_ADMIN] as const;

// Checkout-e logged-in user coupon validate/apply kore
router.post(
  "/validate",
  checkAuth(...allRoles),
  validateRequest(couponValidation.validateCouponSchema),
  couponController.validateCoupon,
);

// Admin CRUD (shudhu admin role)
router.get("/", checkAuth(...adminRoles), couponController.listCoupons);
router.post(
  "/",
  checkAuth(...superAdminOnly),
  validateRequest(couponValidation.createCouponSchema),
  couponController.createCoupon,
);
router.patch(
  "/:id",
  checkAuth(...superAdminOnly),
  validateRequest(couponValidation.updateCouponSchema),
  couponController.updateCoupon,
);
router.delete("/:id", checkAuth(...superAdminOnly), couponController.deleteCoupon);

export const couponRoutes = router;
