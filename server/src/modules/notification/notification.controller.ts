import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { notificationService } from "./notification.service";

const getNotifications = catchAsync(async (req: Request, res: Response) => {
  const data = await notificationService.getNotifications(req.user.id, req.query);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Notifications fetched successfully",
    data,
  });
});

const getUnreadCount = catchAsync(async (req: Request, res: Response) => {
  const data = await notificationService.getUnreadCount(req.user.id);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Unread notification count fetched successfully",
    data,
  });
});

const markRead = catchAsync(async (req: Request, res: Response) => {
  const data = await notificationService.markRead(req.user.id, req.params.id as string);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Notification marked as read",
    data,
  });
});

const markAllRead = catchAsync(async (req: Request, res: Response) => {
  const data = await notificationService.markAllRead(req.user.id);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "All notifications marked as read",
    data,
  });
});

export const notificationController = {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
};
