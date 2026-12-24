import { apiFetch } from "@/service/api-client";

export const dashboardService = {
    getCustomerDashboard: () => apiFetch("/dashboard/customer"),

    getAdminDashboard: () => apiFetch("/dashboard/admin"),

    getAdminUsers: () => apiFetch("/dashboard/admin/users"),

    getAdminProducts: () => apiFetch("/dashboard/admin/products"),

    approveProduct: (id: string) =>
        apiFetch(`/dashboard/admin/products/${encodeURIComponent(id)}/approve`, {
            method: "PATCH",
        }),
};
