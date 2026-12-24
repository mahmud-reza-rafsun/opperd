"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
    accountService,
    type UpdatePreferencesPayload,
    type UpdateProfilePayload,
} from "@/service/account.service";
import {
    siteSettingService,
    type UpdateSiteSettingsPayload,
} from "@/service/coupon.service";
import { productService } from "@/service/product.service";

// Client component theke server action diye backend call hoy
// (auth cookie httpOnly, api-client server-side) — coupon.action er motoi.
// Backend/env down thakle clear error ferot jay, fake success na.

const AUTH_COOKIE_NAMES = [
    "better-auth.session_token",
    "__Secure-better-auth.session_token",
    "accessToken",
    "refreshToken",
];

async function clearAuthCookies() {
    const cookieStore = await cookies();
    AUTH_COOKIE_NAMES.forEach((name) => cookieStore.delete(name));
    revalidatePath("/", "layout");
}

export async function getAccountSettingsAction() {
    const res = await accountService.getSettings();
    if (res.error || !res.data) {
        return { success: false as const, error: res.error || "Settings could not be loaded.", status: res.status };
    }
    return { success: true as const, data: res.data };
}

export async function updateProfileAction(payload: UpdateProfilePayload) {
    const res = await accountService.updateProfile(payload);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return { success: true as const, data: res.data };
}

export async function updatePreferencesAction(payload: UpdatePreferencesPayload) {
    const res = await accountService.updatePreferences(payload);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    return { success: true as const, data: res.data };
}

// Avatar upload: product image er motoi POST /api/v1/media/upload (Cloudinary).
// Env na thakle backend clear error dey — setai UI-te toast hobe.
export async function uploadAvatarAction(formData: FormData) {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
        return { success: false as const, error: "Please choose an image first." };
    }
    if (!file.type.startsWith("image/")) {
        return { success: false as const, error: "That file is not an image." };
    }
    if (file.size > 5 * 1024 * 1024) {
        return { success: false as const, error: "Image is larger than 5MB." };
    }

    const uploadData = new FormData();
    uploadData.append("files", file);

    const res = await productService.uploadMedia(uploadData);
    if (res.error || !res.data?.length) {
        return { success: false as const, error: res.error || "Image upload failed. Please try again." };
    }
    return { success: true as const, url: res.data[0] as string };
}

export async function changePasswordAction(currentPassword: string, newPassword: string) {
    const res = await accountService.changePassword(currentPassword, newPassword);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    return { success: true as const };
}

export async function logoutAllDevicesAction() {
    const res = await accountService.logoutAll();
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    // Sob session batil — nijer cookie-o clear kore login-e pathabo.
    await clearAuthCookies();
    return { success: true as const };
}

export async function deactivateAccountAction(password?: string) {
    const res = await accountService.deactivate(password);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    await clearAuthCookies();
    return { success: true as const };
}

export async function deleteAccountAction(password?: string) {
    const res = await accountService.deleteAccount(password);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    await clearAuthCookies();
    return { success: true as const };
}

// ---- Admin site settings ----

export async function getSiteSettingsAction() {
    const res = await siteSettingService.getSettings();
    if (res.error || !res.data) {
        return { success: false as const, error: res.error || "Site settings could not be loaded.", status: res.status };
    }
    return { success: true as const, data: res.data };
}

export async function updateSiteSettingsAction(payload: UpdateSiteSettingsPayload) {
    const res = await siteSettingService.updateSettings(payload);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidatePath("/", "layout");
    return { success: true as const, data: res.data };
}
