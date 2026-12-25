import { NextResponse } from "next/server";
import { apiFetch } from "@/service/api-client";

export async function PATCH(
    _req: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    const { id } = await params;
    const result = await apiFetch(`/notifications/${encodeURIComponent(id)}/read`, {
        method: "PATCH",
    });
    if (result.error) {
        return NextResponse.json(
            { success: false, error: result.error },
            { status: result.status || 500 },
        );
    }
    return NextResponse.json({ success: true, data: result.data });
}
