"use server";

import { revalidatePath } from "next/cache";
import {
    couponService,
    siteSettingService,
    type CreateCouponPayload,
    type FestivalTheme,
} from "@/service/coupon.service";

// Client component theke server action diye backend call hoy
// (auth cookie httpOnly, api-client server-side).
// Server/env na thakle error clear bhabe ferot jay — fake success na.

export async function validateCouponAction(code: string, subtotal: number) {
    const res = await couponService.validate(code, subtotal);
    if (res.error || !res.data) {
        return { success: false as const, error: res.error || "Coupon could not be applied.", status: res.status };
    }
    return { success: true as const, data: res.data };
}

export async function listCouponsAction() {
    const res = await couponService.list();
    if (res.error || !res.data) {
        return { success: false as const, error: res.error || "Coupons could not be loaded.", status: res.status };
    }
    return { success: true as const, data: res.data };
}

export async function createCouponAction(payload: CreateCouponPayload) {
    const res = await couponService.create(payload);
    if (res.error || !res.data) {
        return { success: false as const, error: res.error || "Coupon could not be created.", status: res.status };
    }
    revalidatePath("/dashboard");
    return { success: true as const, data: res.data };
}

export async function updateCouponAction(id: string, payload: Partial<CreateCouponPayload>) {
    const res = await couponService.update(id, payload);
    if (res.error || !res.data) {
        return { success: false as const, error: res.error || "Coupon could not be updated.", status: res.status };
    }
    revalidatePath("/dashboard");
    return { success: true as const, data: res.data };
}

export async function deleteCouponAction(id: string) {
    const res = await couponService.remove(id);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidatePath("/dashboard");
    return { success: true as const };
}

export async function getFestivalThemeAction() {
    const res = await siteSettingService.getTheme();
    if (res.error || !res.data) {
        return { success: false as const, error: res.error || "Theme could not be loaded.", status: res.status };
    }
    return { success: true as const, data: res.data };
}

export async function setFestivalThemeAction(
    festivalTheme: FestivalTheme,
    bannerText?: string | null,
) {
    const res = await siteSettingService.updateTheme(festivalTheme, bannerText);
    if (res.error || !res.data) {
        return { success: false as const, error: res.error || "Theme could not be saved.", status: res.status };
    }
    revalidatePath("/", "layout");
    return { success: true as const, data: res.data };
}
