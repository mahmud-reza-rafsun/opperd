import { NextResponse } from "next/server";
import { apiFetch } from "@/service/api-client";

export async function PATCH() {
    const result = await apiFetch("/notifications/read-all", { method: "PATCH" });
    if (result.error) {
        return NextResponse.json(
            { success: false, error: result.error },
            { status: result.status || 500 },
        );
    }
    return NextResponse.json({ success: true, data: result.data });
}
