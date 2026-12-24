"use server";

import { authService } from "@/service/auth.service";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function ForgetPasswordAction(payloadData: { email: string }) {
    try {
        const email = String(payloadData?.email ?? "").trim().toLowerCase();
        if (!EMAIL_RE.test(email)) {
            return { success: false, error: "Please enter a valid email address." };
        }
        const result = await authService.forgetPassword({ email });
        if (!result || result.error) {
            return { success: false, error: result?.error || "Could not send reset code." };
        }
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error?.message || "Could not send reset code." };
    }
}

export async function ResetPasswordAction(payloadData: {
    email: string;
    otp: string;
    newPassword: string;
}) {
    try {
        const email = String(payloadData?.email ?? "").trim().toLowerCase();
        const otp = String(payloadData?.otp ?? "").trim();
        const newPassword = String(payloadData?.newPassword ?? "");
        if (!EMAIL_RE.test(email)) {
            return { success: false, error: "Please enter a valid email address." };
        }
        if (!/^\d{6}$/.test(otp)) {
            return { success: false, error: "Please enter the 6-digit code from your email." };
        }
        if (newPassword.length < 8) {
            return { success: false, error: "Password must be at least 8 characters." };
        }
        const result = await authService.resetPassword({ email, otp, newPassword });
        if (!result || result.error) {
            return { success: false, error: result?.error || "Could not reset password." };
        }
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error?.message || "Could not reset password." };
    }
}
