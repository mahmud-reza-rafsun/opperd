import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { siteSettingService } from "./site-setting.service";

const getTheme = catchAsync(async (_req: Request, res: Response) => {
  const data = await siteSettingService.getTheme();
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Site theme fetched successfully",
    data,
  });
});

const updateTheme = catchAsync(async (req: Request, res: Response) => {
  const data = await siteSettingService.updateTheme(req.body);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Site theme updated successfully",
    data,
  });
});

export const siteSettingController = { getTheme, updateTheme };
