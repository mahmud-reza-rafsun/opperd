"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/service/api-client";

export async function replySupportAction(id: string, message: string) {
    if (!id || !message.trim())
        return { success: false, error: "Reply is empty." };
    const res = await apiFetch(
        `/support/admin/conversations/${encodeURIComponent(id)}/reply`,
        { method: "POST", body: { message: message.trim() } },
    );
    if (res.error) return { success: false, error: res.error };
    revalidatePath("/support");
    return { success: true, error: null };
}

export async function closeSupportAction(id: string) {
    const res = await apiFetch(
        `/support/admin/conversations/${encodeURIComponent(id)}/close`,
        { method: "PATCH", body: {} },
    );
    if (res.error) return { success: false, error: res.error };
    revalidatePath("/support");
    return { success: true, error: null };
}

export async function unblockSupportAction(id: string) {
    const res = await apiFetch(
        `/support/admin/blocks/${encodeURIComponent(id)}`,
        { method: "DELETE" },
    );
    if (res.error) return { success: false, error: res.error };
    revalidatePath("/support");
    return { success: true, error: null };
}
