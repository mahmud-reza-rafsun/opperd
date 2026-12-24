import { apiFetch } from "@/service/api-client";

export type CouponType = "PERCENT" | "FIXED";
export type FestivalTheme =
    | "NORMAL"
    | "EID"
    | "CHRISTMAS"
    | "HALLOWEEN"
    | "BLACK_FRIDAY"
    | "CYBER_MONDAY"
    | "NEW_YEAR"
    | "VALENTINES_DAY"
    | "EASTER"
    | "RAMADAN"
    | "DIWALI"
    | "BOXING_DAY"
    | "MOTHERS_DAY"
    | "SUMMER_SALE";

export interface Coupon {
    id: string;
    code: string;
    type: CouponType;
    value: string | number;
    minOrder: string | number;
    expiresAt: string | null;
    usageLimit: number | null;
    usedCount: number;
    isActive: boolean;
    createdAt: string;
}

export interface AppliedCoupon {
    code: string;
    type: CouponType;
    value: number;
    subtotal: number;
    discountAmount: number;
    totalAfterDiscount: number;
}

export interface CreateCouponPayload {
    code: string;
    type: CouponType;
    value: number;
    minOrder?: number;
    expiresAt?: string | null;
    usageLimit?: number | null;
    isActive?: boolean;
}

export const couponService = {
    validate: (code: string, subtotal: number) =>
        apiFetch<AppliedCoupon>("/coupons/validate", {
            method: "POST",
            body: { code, subtotal },
        }),

    // Admin
    list: () => apiFetch<Coupon[]>("/coupons"),
    create: (payload: CreateCouponPayload) =>
        apiFetch<Coupon>("/coupons", { method: "POST", body: payload }),
    update: (id: string, payload: Partial<CreateCouponPayload>) =>
        apiFetch<Coupon>(`/coupons/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: payload,
        }),
    remove: (id: string) =>
        apiFetch(`/coupons/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

export interface SiteSettings {
    siteName: string;
    contactEmail: string | null;
    contactPhone: string | null;
    commissionPercent: string | number;
    deliveryCharge: string | number;
    festivalTheme: FestivalTheme;
    bannerText: string | null;
}

export interface UpdateSiteSettingsPayload {
    siteName?: string;
    contactEmail?: string;
    contactPhone?: string;
    commissionPercent?: number;
    deliveryCharge?: number;
}

export const siteSettingService = {
    getSettings: () => apiFetch<SiteSettings>("/site-settings"),
    // Admin
    updateSettings: (payload: UpdateSiteSettingsPayload) =>
        apiFetch<SiteSettings>("/site-settings", { method: "PUT", body: payload }),
    getTheme: () =>
        apiFetch<{ festivalTheme: FestivalTheme; bannerText: string | null }>(
            "/site-settings/theme",
        ),
    // Admin
    updateTheme: (festivalTheme: FestivalTheme, bannerText?: string | null) =>
        apiFetch<{ festivalTheme: FestivalTheme; bannerText: string | null }>(
            "/site-settings/theme",
            { method: "PUT", body: { festivalTheme, bannerText } },
        ),
};
