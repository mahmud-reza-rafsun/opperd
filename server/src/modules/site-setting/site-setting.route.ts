import { Router } from "express";
import { Role } from "@prisma/client";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { validateRequest } from "../../shared/middlewares/validateRequest";
import { couponValidation } from "../../zod/coupon.validation";
import { siteSettingValidation } from "../../zod/site-setting.validation";
import { siteSettingController } from "./site-setting.controller";

const router = Router();
// Site settings/theme = SUPER_ADMIN only; CX_ADMIN support kaj kore, site config na.
const adminRoles = [Role.SUPER_ADMIN] as const;

// Public: site settings (naam/contact/commission/delivery/theme)
router.get("/", siteSettingController.getSiteSettings);
// Admin update kore, DB-te persist hoy
router.put(
  "/",
  checkAuth(...adminRoles),
  validateRequest(siteSettingValidation.updateSiteSettingsSchema),
  siteSettingController.updateSiteSettings,
);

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
