import { apiFetch } from "@/service/api-client";

// Account settings API — backend contract onujayi.
// Sob response apiFetch pattern-e { data } akare ashe.

export type ProfileVisibility = "PUBLIC" | "PRIVATE";
export type Appearance = "SYSTEM" | "LIGHT" | "DARK";

export interface AccountSettings {
    id: string;
    name: string | null;
    username: string | null;
    bio: string | null;
    image: string | null;
    email: string;
    emailVerified: boolean;
    phone: string | null;
    countryName: string | null;
    state: string | null;
    city: string | null;
    address: string | null;
    postalCode: string | null;
    role: string;
    authProvider: string | null;
    createdAt: string;
    notifyEmail: boolean;
    notifyOrderUpdates: boolean;
    notifyPromotions: boolean;
    notifyMessages: boolean;
    profileVisibility: ProfileVisibility;
    showEmail: boolean;
    showPhone: boolean;
    appearance: Appearance;
    language: string;
    deactivatedAt: string | null;
}

export interface UpdateProfilePayload {
    name?: string;
    username?: string;
    bio?: string;
    image?: string | null;
    phone?: string;
    countryName?: string;
    state?: string;
    city?: string;
    address?: string;
    postalCode?: string;
}

export interface UpdatePreferencesPayload {
    notifyEmail?: boolean;
    notifyOrderUpdates?: boolean;
    notifyPromotions?: boolean;
    notifyMessages?: boolean;
    profileVisibility?: ProfileVisibility;
    showEmail?: boolean;
    showPhone?: boolean;
    appearance?: Appearance;
    language?: string;
}

export const accountService = {
    getSettings: () => apiFetch<AccountSettings>("/account/settings"),

    updateProfile: (payload: UpdateProfilePayload) =>
        apiFetch<AccountSettings>("/account/profile", {
            method: "PATCH",
            body: payload,
        }),

    updatePreferences: (payload: UpdatePreferencesPayload) =>
        apiFetch<AccountSettings>("/account/preferences", {
            method: "PATCH",
            body: payload,
        }),

    changePassword: (currentPassword: string, newPassword: string) =>
        apiFetch("/account/change-password", {
            method: "POST",
            body: { currentPassword, newPassword },
        }),

    logoutAll: () => apiFetch("/account/logout-all", { method: "POST" }),

    deactivate: (password?: string) =>
        apiFetch("/account/deactivate", {
            method: "POST",
            body: password ? { password } : {},
        }),

    deleteAccount: (password?: string) =>
        apiFetch("/account", {
            method: "DELETE",
            body: { ...(password ? { password } : {}), confirm: "DELETE" },
        }),
};
