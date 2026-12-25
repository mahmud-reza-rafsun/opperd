import { Router } from "express";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { notificationController } from "./notification.controller";

const router = Router();

// Bell shudhu logged-in user-er: sob route-i auth protected.
router.get("/", checkAuth(), notificationController.getNotifications);
router.get("/unread-count", checkAuth(), notificationController.getUnreadCount);
router.patch("/read-all", checkAuth(), notificationController.markAllRead);
router.patch("/:id/read", checkAuth(), notificationController.markRead);

export const notificationRoutes = router;
