import { Request, Response } from "express";
import status from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { cookieUtils } from "../../shared/utils/cookie";
import { tokenUtils } from "../../shared/utils/token";
import { buildTokenPayload } from "../auth/auth.service";
import { accountService } from "./account.service";

// Logout-er motoi auth cookie gula clear kora hoy
// (logout-all / deactivate / delete-er por current device-o out).
const clearAuthCookies = (res: Response) => {
  const options = {
    httpOnly: true,
    secure: true,
    sameSite: "none" as const,
    path: "/",
  };
  cookieUtils.clearCookie(res, "accessToken", options);
  cookieUtils.clearCookie(res, "refreshToken", options);
  cookieUtils.clearCookie(res, "better-auth.session_token", options);
};

const getSettings = catchAsync(async (req: Request, res: Response) => {
  const data = await accountService.getSettings(req.user.id);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Account settings fetched successfully",
    data,
  });
});

const updateProfile = catchAsync(async (req: Request, res: Response) => {
  const data = await accountService.updateProfile(req.user.id, req.body);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Profile updated successfully",
    data,
  });
});

const updatePreferences = catchAsync(async (req: Request, res: Response) => {
  const data = await accountService.updatePreferences(req.user.id, req.body);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Preferences updated successfully",
    data,
  });
});

const changePassword = catchAsync(async (req: Request, res: Response) => {
  const currentSessionToken = req.cookies?.["better-auth.session_token"];
  const { user } = await accountService.changePassword(
    req.user.id,
    req.body,
    currentSessionToken,
  );

  // tokenVersion bere geche bole purono JWT batil — current device-er
  // jonno fresh access/refresh cookie diye deya hoy, jate login thake.
  const payload = buildTokenPayload(user);
  tokenUtils.setAccessTokenCookie(res, tokenUtils.getAccessToken(payload));
  tokenUtils.setRefreshTokenCookie(res, tokenUtils.getRefreshToken(payload));

  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Password changed successfully. Other sessions have been logged out.",
    data: { passwordChanged: true },
  });
});

const logoutAll = catchAsync(async (req: Request, res: Response) => {
  const data = await accountService.logoutAll(req.user.id);
  clearAuthCookies(res);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Logged out from all devices successfully",
    data,
  });
});

const deactivateAccount = catchAsync(async (req: Request, res: Response) => {
  const data = await accountService.deactivateAccount(
    req.user.id,
    req.body ?? {},
  );
  clearAuthCookies(res);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Account deactivated successfully. Log in again to reactivate it.",
    data,
  });
});

const deleteAccount = catchAsync(async (req: Request, res: Response) => {
  const data = await accountService.deleteAccount(req.user.id, req.body);
  clearAuthCookies(res);
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Account deleted successfully",
    data,
  });
});

const getPublicProfile = catchAsync(async (req: Request, res: Response) => {
  const data = await accountService.getPublicProfile(
    String(req.params.username),
  );
  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Profile fetched successfully",
    data,
  });
});

export const accountController = {
  getSettings,
  updateProfile,
  updatePreferences,
  changePassword,
  logoutAll,
  deactivateAccount,
  deleteAccount,
  getPublicProfile,
};
