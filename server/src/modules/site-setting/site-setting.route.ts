import { Router } from "express";
import { Role } from "@prisma/client";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { validateRequest } from "../../shared/middlewares/validateRequest";
import { couponValidation } from "../../zod/coupon.validation";
import { siteSettingController } from "./site-setting.controller";

const router = Router();
const adminRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN] as const;

// Public: site-wide festival theme sobai pabe
router.get("/theme", siteSettingController.getTheme);
// Admin set kore, DB-te persist hoy
router.put(
  "/theme",
  checkAuth(...adminRoles),
  validateRequest(couponValidation.updateThemeSchema),
  siteSettingController.updateTheme,
);

export const siteSettingRoutes = router;
