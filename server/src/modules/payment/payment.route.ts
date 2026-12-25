import { Router } from "express";
import express from "express";
import rateLimit from "express-rate-limit";
import { Role } from "@prisma/client";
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

// Webhook/callback gateway theke ashe (shared IP hote pare) — limit beshi,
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

// Stripe webhook: signature verify er jonno raw body (app.ts eo raw parser
// global json er age bosano ache).
router.post(
  "/stripe/webhook",
  callbackLimiter,
  express.raw({ type: "application/json" }),
  paymentController.stripeWebhook,
);

// bKash direct merchant (tokenized checkout)
router.post(
  "/bkash/create",
  checkoutLimiter,
  checkAuth(),
  paymentController.createBkashPayment,
);

// bKash callback GET redirect — auth thake na, execute diye verify kore
// tobei PAID mark hoy.
router.get("/bkash/callback", callbackLimiter, paymentController.bkashCallback);

// Admin refund (Stripe/bKash original method e ferot)
router.post(
  "/refund",
  checkoutLimiter,
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN),
  paymentController.refundOrder,
);

export const paymentRoutes = router;
