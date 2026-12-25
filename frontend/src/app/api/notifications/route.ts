import { NextResponse } from "next/server";
import { apiFetch } from "@/service/api-client";

// Browser theke stable same-origin route: httpOnly auth cookie
// server-side apiFetch backend-e forward kore.
export async function GET() {
    const result = await apiFetch("/notifications?limit=20");
    if (result.error) {
        return NextResponse.json(
            { success: false, error: result.error },
            { status: result.status || 500 },
        );
    }
    return NextResponse.json({ success: true, data: result.data });
}
