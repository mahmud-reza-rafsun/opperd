import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { supportService } from "./support.service";

const sendMessage = catchAsync(async (req: Request, res: Response) => {
  const data = await supportService.sendMessage(
    String(req.body?.visitorId ?? ""),
    String(req.body?.message ?? ""),
    req.user?.id,
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Reply generated",
    data,
  });
});

const getMessages = catchAsync(async (req: Request, res: Response) => {
  const data = await supportService.getMessages(
    String(req.params.visitorId ?? ""),
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Messages fetched",
    data,
  });
});

const adminList = catchAsync(async (_req: Request, res: Response) => {
  const data = await supportService.adminListConversations();
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Conversations fetched",
    data,
  });
});

const adminReply = catchAsync(async (req: Request, res: Response) => {
  const data = await supportService.adminReply(
    String(req.params.id),
    String(req.body?.message ?? ""),
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Reply sent",
    data,
  });
});

const adminClose = catchAsync(async (req: Request, res: Response) => {
  const data = await supportService.adminClose(String(req.params.id));
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Conversation closed",
    data,
  });
});

const adminBlocks = catchAsync(async (_req: Request, res: Response) => {
  const data = await supportService.adminListBlocks();
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Blocked list fetched",
    data,
  });
});

const adminUnblock = catchAsync(async (req: Request, res: Response) => {
  const data = await supportService.adminUnblock(String(req.params.id));
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Visitor unblocked",
    data,
  });
});

export const supportController = {
  sendMessage,
  getMessages,
  adminList,
  adminReply,
  adminClose,
  adminBlocks,
  adminUnblock,
};
