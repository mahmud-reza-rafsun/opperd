import { Router } from "express";
import { Role } from "@prisma/client";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { validateRequest } from "../../shared/middlewares/validateRequest";
import { visitLimiter } from "../../config/rateLimit";
import { analyticsValidation } from "../../zod/analytics.validation";
import { analyticsController } from "./analytics.controller";

const router = Router();

const adminRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN] as const;

// Public: website visitor page visit record kore (anonymous).
router.post(
  "/visit",
  visitLimiter,
  validateRequest(analyticsValidation.trackVisitSchema),
  analyticsController.trackVisit,
);

// Admin-only: daily visitor analytics.
router.get("/visitors", checkAuth(...adminRoles), analyticsController.getVisitors);

export const analyticsRoutes = router;
