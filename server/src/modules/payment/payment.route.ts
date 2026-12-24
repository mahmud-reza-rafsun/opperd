import { Router } from "express";
import express from "express";
import rateLimit from "express-rate-limit";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { paymentController } from "./payment.controller";

const router = Router();

// Checkout/init: ek user/IP theke spam charge-session banano bondho.
const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many payment requests, please try again later",
  },
});

// Webhook/IPN gateway theke ashe (shared IP hote pare) — limit beshi,
// kintu abuse thekanor jonno cap ache. Idempotency service layer e.
const callbackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests" },
});

// Auth lagbe — nijer order chara onner order e payment na (service eo check ache).
router.post(
  "/stripe/checkout",
  checkoutLimiter,
  checkAuth(),
  paymentController.createStripeCheckout,
);

// Stripe webhook: signature verify er jonno raw body. NOTE: app.ts er global
// express.json() age chole, tai sothik raw body pete hole ei route er jonno
// express.raw() global parser er age bosate hobe (controller e fallback ache).
router.post(
  "/stripe/webhook",
  callbackLimiter,
  express.raw({ type: "application/json" }),
  paymentController.stripeWebhook,
);

router.post(
  "/sslcommerz/init",
  checkoutLimiter,
  checkAuth(),
  paymentController.initSslCommerz,
);

// SSLCommerz callback gulo form-urlencoded POST kore, auth thake na —
// tai success/IPN validation API diye verify kore tobei PAID mark hoy.
const formBody = express.urlencoded({ extended: true });
router.post("/sslcommerz/success", callbackLimiter, formBody, paymentController.sslCommerzSuccess);
router.post("/sslcommerz/fail", callbackLimiter, formBody, paymentController.sslCommerzFail);
router.post("/sslcommerz/cancel", callbackLimiter, formBody, paymentController.sslCommerzCancel);
router.post("/sslcommerz/ipn", callbackLimiter, formBody, paymentController.sslCommerzIpn);

export const paymentRoutes = router;
