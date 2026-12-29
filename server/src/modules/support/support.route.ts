import { Router } from "express";
import rateLimit from "express-rate-limit";
import { Role } from "@prisma/client";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { supportController } from "./support.controller";

const router = Router();

// Chat spam rate limit: ek IP theke 15 minute-e 30 message.
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many messages, please wait a few minutes.",
  },
});

// Public chatbot (login charao cholbe, login thakle userId boshe)
router.post("/chat", chatLimiter, supportController.sendMessage);
router.get("/chat/:visitorId/messages", supportController.getMessages);

// Admin/CX inbox
router.get(
  "/admin/conversations",
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN),
  supportController.adminList,
);
router.post(
  "/admin/conversations/:id/reply",
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN),
  supportController.adminReply,
);
router.patch(
  "/admin/conversations/:id/close",
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN),
  supportController.adminClose,
);
router.get(
  "/admin/blocks",
  checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN),
  supportController.adminBlocks,
);
// Unblock sudhu SUPER_ADMIN
router.delete(
  "/admin/blocks/:id",
  checkAuth(Role.SUPER_ADMIN),
  supportController.adminUnblock,
);

export const supportRoutes = router;
