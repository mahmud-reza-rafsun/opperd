import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { couponService } from "./coupon.service";

const validateCoupon = catchAsync(async (req: Request, res: Response) => {
  const data = await couponService.validateCoupon(
    req.body.code,
    req.body.subtotal,
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Coupon applied successfully",
    data,
  });
});

const listCoupons = catchAsync(async (_req: Request, res: Response) => {
  const data = await couponService.listCoupons();
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Coupons fetched successfully",
    data,
  });
});

const createCoupon = catchAsync(async (req: Request, res: Response) => {
  const data = await couponService.createCoupon(req.body);
  sendResponse(res, {
    status: status.CREATED,
    success: true,
    message: "Coupon created successfully",
    data,
  });
});

const updateCoupon = catchAsync(async (req: Request, res: Response) => {
  const data = await couponService.updateCoupon(req.params.id as string, req.body);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Coupon updated successfully",
    data,
  });
});

const deleteCoupon = catchAsync(async (req: Request, res: Response) => {
  const data = await couponService.deleteCoupon(req.params.id as string);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Coupon deleted successfully",
    data,
  });
});

export const couponController = {
  validateCoupon,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
};
