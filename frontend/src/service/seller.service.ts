import { apiFetch } from "@/service/api-client";
import type {
    KycStatus,
    PayoutRequestStatus,
    SellerPayload,
    SellerStatus,
} from "@/types/seller.type";

// Seller account API — backend contract onujayi.
// Sob call apiFetch pattern-e (server-side, auth cookie forward hoy).

export interface KycPayload {
    tradeLicenseNumber?: string;
    tradeLicenseDocUrl?: string;
    nidNumber?: string;
    nidCardUrl?: string;
}

export const sellerService = {
    // { profile | null }
    getMe: () => apiFetch("/seller/me"),

    create: (payload: SellerPayload) =>
        apiFetch("/seller", { method: "POST", body: payload }),

    updateMe: (payload: Partial<SellerPayload>) =>
        apiFetch("/seller/me", { method: "PATCH", body: payload }),

    getDashboard: () => apiFetch("/seller/dashboard"),

    requestPayout: (amount: number) =>
        apiFetch("/seller/payout-requests", { method: "POST", body: { amount } }),

    // KYC submit: Verified Seller hote trade license number + document must.
    submitKyc: (payload: KycPayload) =>
        apiFetch("/seller/kyc", { method: "POST", body: payload }),

    // ---- admin ----
    adminList: () => apiFetch("/seller/admin/list"),

    adminSetStatus: (id: string, status: SellerStatus) =>
        apiFetch(`/seller/admin/${encodeURIComponent(id)}/status`, {
            method: "PATCH",
            body: { status },
        }),

    adminSetPayoutStatus: (id: string, status: PayoutRequestStatus) =>
        apiFetch(`/seller/admin/payout-requests/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: { status },
        }),

    adminSetKyc: (id: string, status: Extract<KycStatus, "VERIFIED" | "REJECTED">, note?: string) =>
        apiFetch(`/seller/admin/${encodeURIComponent(id)}/kyc`, {
            method: "PATCH",
            body: { status, ...(note ? { note } : {}) },
        }),
};
