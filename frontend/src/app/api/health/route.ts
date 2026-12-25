import { NextResponse } from "next/server";
import { env } from "@/lib/env";

// Login/join page khulle backend warm korar jonno ei route call hoy.
// Backend /health-e ping kore shudhu success/status ferot dei —
// missing env-er naam client-e pathai na.
export async function GET() {
    try {
        const res = await fetch(`${env.BACKEND_URL.replace(/\/+$/, "")}/health`, {
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
        });
        return NextResponse.json(
            { success: res.ok },
            { status: res.ok ? 200 : 503 },
        );
    } catch {
        return NextResponse.json({ success: false }, { status: 503 });
    }
}
