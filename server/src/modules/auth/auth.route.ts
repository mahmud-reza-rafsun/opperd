import { Role } from "@prisma/client";

import { Router } from "express";
import { authController } from "./auth.controller";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { authLimiter } from "../../config/rateLimit";

const router = Router()

router.post("/register", authLimiter, authController.registerUser)
router.post("/login", authLimiter, authController.loginUser)
router.get("/me", checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER), authController.getMe)
router.get("/session", checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER), authController.getUserSession)
router.post("/refresh-token", authLimiter, authController.getNewToken)
router.post("/change-password", checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER), authController.changePassword)
router.post("/logout", checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER), authController.logoutUser)
router.post("/verify-email", authLimiter, authController.verifyEmail)
router.post("/forget-password", authLimiter, authController.forgetPassword)
router.post("/reset-password", authLimiter, authController.resetPassword)
router.post("/resend-otp", authLimiter, authController.resendOTP);


router.post("/google-login", authLimiter, authController.googleLogin);


router.patch(
  "/profile",
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER),
  authController.updateProfile,
);

export const authRoutes = router;
