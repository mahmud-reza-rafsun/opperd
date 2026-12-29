import { NextRequest, NextResponse } from "next/server";
import { Roles } from "./constants/role";
import { env } from "./lib/env";

// Shudhu admin role dhukte parbe emon page gulo.
// /settings ekhane nai — customer/seller/admin sobar nijer settings ache.
const ADMIN_PATHS = ["/users", "/manage-products", "/manage-orders", "/sellers", "/support"];

// Backend theke asha auth cookie-r nam gulo. Frontend nije kono
// cookie bosay na — shudhu request-er cookie backend-e forward kore.
const AUTH_COOKIE_NAMES = [
    "accessToken",
    "better-auth.session_token",
    "better_auth.session_token",
];

function loginRedirect(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    const loginUrl = new URL("/login", request.url);
    // Login-er por jeno thik ei page-ei fire ashe.
    loginUrl.searchParams.set("redirect", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
}

// Backend /auth/me diye login ache kina + role jachai kori.
// Cookie na thakle backend-e call-i kori na.
async function getRole(request: NextRequest): Promise<string | null> {
    const hasAuthCookie = AUTH_COOKIE_NAMES.some((name) =>
        request.cookies.has(name),
    );
    if (!hasAuthCookie) return null;

    try {
        const res = await fetch(`${env.BACKEND_URL}/api/v1/auth/me`, {
            method: "GET",
            headers: { Cookie: request.headers.get("cookie") || "" },
            cache: "no-store",
        });
        if (!res.ok) return null;

        const result = await res.json().catch(() => null);
        const user = result?.data ?? result;
        return user?.role ?? null;
    } catch {
        // Backend-e pouchano na gele protected page-e dhukte dibo na.
        return null;
    }
}

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    const role = await getRole(request);

    // Login nai -> /login?redirect=<page>
    if (!role) {
        return loginRedirect(request);
    }

    // Admin page-e customer dhukle nijer dashboard-e pathiye dibo.
    const isAdminPath = ADMIN_PATHS.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
    );
    if (isAdminPath && role !== Roles.superAdmin && role !== Roles.cxAdmin) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/dashboard/:path*",
        "/users/:path*",
        "/manage-products/:path*",
        "/manage-orders/:path*",
        "/sellers/:path*",
        "/support/:path*",
        "/settings",
        "/profile",
        "/sell",
        "/checkout",
        "/orders/:path*",
    ],
};
