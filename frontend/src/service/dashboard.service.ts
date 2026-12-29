import { apiFetch } from "@/service/api-client";

export const dashboardService = {
    getCustomerDashboard: () => apiFetch("/dashboard/customer"),

    getAdminDashboard: () => apiFetch("/dashboard/admin"),

    getAdminUsers: () => apiFetch("/dashboard/admin/users?limit=100"),

    getAdminProducts: () => apiFetch("/dashboard/admin/products?limit=100"),

    getVisitors: (days: 7 | 30 = 30) =>
        apiFetch(`/analytics/visitors?days=${days}`),

    approveProduct: (id: string) =>
        apiFetch(`/dashboard/admin/products/${encodeURIComponent(id)}/approve`, {
            method: "PATCH",
        }),
};
