import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { orderService } from "./order.service";
import { deviceFingerprint } from "./order-risk";

const createOrder = catchAsync(async (req: Request, res: Response) => {
  const body = req.body;
  // Flat ba nested shipping, duitai support
  const payload = {
    items: body.items,
    shippingName: body.shippingName ?? body.shipping?.name,
    shippingPhone: body.shippingPhone ?? body.shipping?.phone,
    shippingAddress: body.shippingAddress ?? body.shipping?.address,
    shippingCity: body.shippingCity ?? body.shipping?.city,
    shippingCountry: body.shippingCountry ?? body.shipping?.country,
    shippingPostalCode: body.shippingPostalCode ?? body.shipping?.postalCode,
    paymentMethod: body.paymentMethod,
    note: body.note,
    couponCode: body.couponCode,
    buyerCountryCode: body.buyerCountryCode,
  };

  const forwarded = req.headers["x-forwarded-for"];
  const ip =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim() ||
    req.ip;
  const data = await orderService.createOrder(req.user.id, payload, {
    ip,
    deviceFingerprint: deviceFingerprint(
      req.headers["user-agent"],
      req.headers["accept-language"],
    ),
  });

  sendResponse(res, {
    status: status.CREATED,
    success: true,
    message: "Order placed successfully",
    data,
  });
});

const getMyOrders = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await orderService.getMyOrders(req.user.id, req.query);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "My orders fetched successfully",
    data,
    meta,
  });
});

const getAllOrders = catchAsync(async (req: Request, res: Response) => {
  const { data, meta } = await orderService.getAllOrders(req.query);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Orders fetched successfully",
    data,
    meta,
  });
});

const getOrderById = catchAsync(async (req: Request, res: Response) => {
  const data = await orderService.getOrderById(req.params.id as string, req.user);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Order fetched successfully",
    data,
  });
});

const updateOrderStatus = catchAsync(async (req: Request, res: Response) => {
  const data = await orderService.updateOrderStatus(
    req.params.id as string,
    req.body,
    req.user.role,
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Order status updated successfully",
    data,
  });
});

const blockPhone = catchAsync(async (req: Request, res: Response) => {
  const data = await orderService.blockPhone(req.user.id, req.body.phone, req.body.reason);
  sendResponse(res, { status: status.OK, success: true, message: "Phone number blocked", data });
});
const unblockPhone = catchAsync(async (req: Request, res: Response) => {
  const data = await orderService.unblockPhone(req.params.phone as string);
  sendResponse(res, { status: status.OK, success: true, message: "Phone number unblocked", data });
});
const listBlockedPhones = catchAsync(async (_req: Request, res: Response) => {
  const data = await orderService.listBlockedPhones();
  sendResponse(res, { status: status.OK, success: true, message: "Blocked phones fetched", data });
});

export const orderController = {
  blockPhone,
  unblockPhone,
  listBlockedPhones,
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};
