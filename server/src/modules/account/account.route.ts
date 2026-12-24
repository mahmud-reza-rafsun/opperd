import { Router } from "express";
import { Role } from "@prisma/client";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { validateRequest } from "../../shared/middlewares/validateRequest";
import { authLimiter } from "../../config/rateLimit";
import { accountValidation } from "../../zod/account.validation";
import { accountController } from "./account.controller";

const router = Router();
const allRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER] as const;

// Public profile — login charai, privacy setting mene
router.get(
  "/public/:username",
  validateRequest(accountValidation.publicProfileSchema),
  accountController.getPublicProfile,
);

router.get("/settings", checkAuth(...allRoles), accountController.getSettings);

router.patch(
  "/profile",
  checkAuth(...allRoles),
  validateRequest(accountValidation.updateProfileSchema),
  accountController.updateProfile,
);

router.patch(
  "/preferences",
  checkAuth(...allRoles),
  validateRequest(accountValidation.updatePreferencesSchema),
  accountController.updatePreferences,
);

// Sensitive action gula-te auth rate limit
router.post(
  "/change-password",
  authLimiter,
  checkAuth(...allRoles),
  validateRequest(accountValidation.changePasswordSchema),
  accountController.changePassword,
);

router.post(
  "/logout-all",
  authLimiter,
  checkAuth(...allRoles),
  accountController.logoutAll,
);

router.post(
  "/deactivate",
  authLimiter,
  checkAuth(...allRoles),
  validateRequest(accountValidation.deactivateSchema),
  accountController.deactivateAccount,
);

router.delete(
  "/",
  authLimiter,
  checkAuth(...allRoles),
  validateRequest(accountValidation.deleteAccountSchema),
  accountController.deleteAccount,
);

export const accountRoutes = router;
