import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { sellerService } from "./seller.service";

const getMyProfile = catchAsync(async (req: Request, res: Response) => {
  const data = await sellerService.getMyProfile(req.user.id);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Seller profile fetched successfully",
    data,
  });
});

const createSellerProfile = catchAsync(async (req: Request, res: Response) => {
  const profile = await sellerService.createSellerProfile(req.user.id, req.body);
  sendResponse(res, {
    status: status.CREATED,
    success: true,
    message: "Seller account created successfully",
    data: { profile },
  });
});

const updateMyProfile = catchAsync(async (req: Request, res: Response) => {
  const data = await sellerService.updateMyProfile(req.user.id, req.body);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Seller profile updated successfully",
    data,
  });
});

const submitKyc = catchAsync(async (req: Request, res: Response) => {
  const data = await sellerService.submitKyc(req.user.id, req.body);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "KYC submitted successfully",
    data,
  });
});

const getDashboard = catchAsync(async (req: Request, res: Response) => {
  const data = await sellerService.getDashboard(req.user.id);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Seller dashboard fetched successfully",
    data,
  });
});

const createPayoutRequest = catchAsync(async (req: Request, res: Response) => {
  const data = await sellerService.createPayoutRequest(req.user.id, req.body);
  sendResponse(res, {
    status: status.CREATED,
    success: true,
    message: "Payout request submitted successfully",
    data,
  });
});

const getAdminList = catchAsync(async (req: Request, res: Response) => {
  const data = await sellerService.getAdminList();
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Sellers fetched successfully",
    data,
  });
});

const updateSellerStatus = catchAsync(async (req: Request, res: Response) => {
  const data = await sellerService.updateSellerStatus(
    req.params.id as string,
    req.body,
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Seller status updated successfully",
    data,
  });
});

const updateSellerKyc = catchAsync(async (req: Request, res: Response) => {
  const data = await sellerService.updateSellerKyc(
    req.params.id as string,
    req.body,
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Seller KYC updated successfully",
    data,
  });
});

const updatePayoutRequest = catchAsync(async (req: Request, res: Response) => {
  const data = await sellerService.updatePayoutRequest(
    req.params.id as string,
    req.body,
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Payout request updated successfully",
    data,
  });
});

export const sellerController = {
  getMyProfile,
  createSellerProfile,
  updateMyProfile,
  submitKyc,
  getDashboard,
  createPayoutRequest,
  getAdminList,
  updateSellerStatus,
  updateSellerKyc,
  updatePayoutRequest,
};
