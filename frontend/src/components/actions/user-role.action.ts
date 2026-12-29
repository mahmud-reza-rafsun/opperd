"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/service/api-client";

// Role change sudhu SUPER_ADMIN — backend route-e enforce hoy,
// CX_ADMIN/customer call korle 403 ashe.
export async function updateUserRoleAction(
    id: string,
    role: "SUPER_ADMIN" | "CX_ADMIN" | "CUSTOMER",
) {
    if (!id) return { success: false, error: "User not found." };
    if (!["SUPER_ADMIN", "CX_ADMIN", "CUSTOMER"].includes(role)) {
        return { success: false, error: "Invalid role." };
    }
    const res = await apiFetch(
        `/dashboard/admin/users/${encodeURIComponent(id)}/role`,
        { method: "PATCH", body: { role } },
    );
    if (res.error) return { success: false, error: res.error };
    revalidatePath("/users");
    revalidatePath("/dashboard");
    return { success: true, error: null };
}
