import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { dashboardService } from "./dashboard.service";

const getCustomerDashboard = catchAsync(async (req: Request, res: Response) => {
  const data = await dashboardService.getCustomerDashboard(req.user.id, req.query);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Customer dashboard fetched successfully",
    data,
  });
});

const getAdminDashboard = catchAsync(async (_req: Request, res: Response) => {
  const data = await dashboardService.getAdminDashboard();
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Admin dashboard fetched successfully",
    data,
  });
});

const getAdminUsers = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await dashboardService.getAdminUsers(req.query);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Users fetched successfully",
    data,
    meta,
  });
});

const getAdminProducts = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await dashboardService.getAdminProducts(req.query);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Products fetched successfully",
    data,
    meta,
  });
});

const approveProduct = catchAsync(async (req: Request, res: Response) => {
  const data = await dashboardService.approveProduct(
    req.params.id as string,
    req.body ?? {},
    req.user.role,
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message:
      data.status === "BANNED"
        ? "Product banned successfully"
        : "Product approved successfully",
    data,
  });
});

const updateUserRole = catchAsync(async (req: Request, res: Response) => {
  const data = await dashboardService.updateUserRole(
    req.user.id,
    req.params.id as string,
    req.body.role,
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "User role updated successfully",
    data,
  });
});

export const dashboardController = {
  getCustomerDashboard,
  getAdminDashboard,
  getAdminUsers,
  getAdminProducts,
  approveProduct,
  updateUserRole,
};
