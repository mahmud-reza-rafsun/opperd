import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { analyticsService } from "./analytics.service";

const trackVisit = catchAsync(async (req: Request, res: Response) => {
  const data = await analyticsService.trackVisit(req.body);
  sendResponse(res, {
    status: status.CREATED,
    success: true,
    message: "Visit tracked",
    data,
  });
});

const getVisitors = catchAsync(async (req: Request, res: Response) => {
  const data = await analyticsService.getVisitorsAnalytics(req.query);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Visitors analytics fetched successfully",
    data,
  });
});

export const analyticsController = {
  trackVisit,
  getVisitors,
};
