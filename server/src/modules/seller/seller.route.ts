import { Role } from "@prisma/client";
import { Router } from "express";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { sellerController } from "./seller.controller";

const router = Router();

// Seller account free — logged-in user holei khola jay (NID must)
router.get("/me", checkAuth(), sellerController.getMyProfile);
router.post("/", checkAuth(), sellerController.createSellerProfile);
router.patch("/me", checkAuth(), sellerController.updateMyProfile);
router.post("/kyc", checkAuth(), sellerController.submitKyc);
router.get("/dashboard", checkAuth(), sellerController.getDashboard);
router.post("/payout-requests", checkAuth(), sellerController.createPayoutRequest);

// Admin: seller list (document shoho), status, KYC ar payout review
router.get(
  "/admin/list",
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN),
  sellerController.getAdminList,
);
router.patch(
  "/admin/payout-requests/:id",
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN),
  sellerController.updatePayoutRequest,
);
router.patch(
  "/admin/:id/status",
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN),
  sellerController.updateSellerStatus,
);
router.patch(
  "/admin/:id/kyc",
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN),
  sellerController.updateSellerKyc,
);

export const sellerRoutes = router;
