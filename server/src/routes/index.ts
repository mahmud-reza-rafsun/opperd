import { Router } from "express";
import { authRoutes } from "../modules/auth/auth.route";
import { productRoutes } from "../modules/product/product.route";
import { categoryRoutes } from "../modules/category/category.route";
import { paymentRoutes } from "../modules/payment/payment.route";
import { mediaRoutes } from "../modules/media/media.route";
import { orderRoutes } from "../modules/order/order.route";
import { dashboardRoutes } from "../modules/dashboard/dashboard.route";
import { couponRoutes } from "../modules/coupon/coupon.route";
import { siteSettingRoutes } from "../modules/site-setting/site-setting.route";
import { accountRoutes } from "../modules/account/account.route";
import { analyticsRoutes } from "../modules/analytics/analytics.route";
import { notificationRoutes } from "../modules/notification/notification.route";
import { sellerRoutes } from "../modules/seller/seller.route";
import { translateRoutes } from "../modules/translate/translate.route";
import { supportRoutes } from "../modules/support/support.route";

const router = Router();

router.use("/auth", authRoutes);
router.use("/products", productRoutes);
router.use("/categories", categoryRoutes);
router.use("/payments", paymentRoutes);
router.use("/media", mediaRoutes);
router.use("/orders", orderRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/coupons", couponRoutes);
router.use("/site-settings", siteSettingRoutes);
router.use("/account", accountRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/notifications", notificationRoutes);
router.use("/seller", sellerRoutes);
router.use("/translate", translateRoutes);
router.use("/support", supportRoutes);

export const apiRoutes = router;
