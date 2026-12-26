import { cache } from "react";
import { env } from "@/lib/env";
import { cookies } from "next/headers";

const NEXT_PUBLIC_BACKEND_URL = env.NEXT_PUBLIC_BACKEND_URL;

// React cache(): ek request-e layout + page dujonei getMe() call
// korleo backend-e ekbar-i jabe (dashboard layout + dashboard page).
const getMeCached = cache(async function () {
        try {
            const cookieStore = await cookies();
            const response = await fetch(`${NEXT_PUBLIC_BACKEND_URL}/api/v1/auth/me`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: cookieStore.toString(),
                },
                cache: "no-store",
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => null);
                return {
                    data: null,
                    error: errorData?.message || "Failed to fetch user profiles",
                };
            }

            const result = await response.json();
            return { data: result?.data ?? result, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
});

export const userService = {
    getMe: getMeCached,

    getSession: async function () {
        try {
            const cookieStore = await cookies();
            const response = await fetch(`${NEXT_PUBLIC_BACKEND_URL}/api/v1/auth/session`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: cookieStore.toString(),
                },
                cache: "no-store",
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => null);
                return {
                    data: null,
                    error: errorData?.message || "Failed to fetch user session",
                };
            }

            const result = await response.json();
            // Backend session object pathay { user: {...} } — caller
            // (proxy/navbar) user tai expect kore, role shoho.
            const session = result?.data ?? result;
            return { data: session?.user ?? session, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    }
}
