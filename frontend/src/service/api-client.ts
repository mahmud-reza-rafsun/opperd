/* eslint-disable @typescript-eslint/no-explicit-any -- generic API response, caller normalize kore */
import { cookies } from "next/headers";
import { cache } from "react";
import { env } from "@/lib/env";

// Server-side API client: auth cookie httpOnly bole browser theke direct
// backend call kora jay na — existing product/user service er motoi
// ekhane cookie + Bearer token forward kora hoy.
const BASE_URL = process.env.BACKEND_URL || env.NEXT_PUBLIC_BACKEND_URL;

export interface ApiResult<T = any> {
    data: T | null;
    error: string | null;
    status: number;
}

// GET dedupe: ek request-e layout+page eki endpoint chaile
// backend-e ekbar-i jabe (React cache, per-request).
const apiFetchGetCached = cache((path: string) => apiFetchInner(path, {}));

export async function apiFetch<T = any>(
    path: string,
    init: { method?: string; body?: unknown } = {},
): Promise<ApiResult<T>> {
    if (!init.method || init.method === "GET") {
        return apiFetchGetCached(path) as Promise<ApiResult<T>>;
    }
    return apiFetchInner(path, init) as Promise<ApiResult<T>>;
}

async function apiFetchInner(
    path: string,
    init: { method?: string; body?: unknown } = {},
): Promise<ApiResult> {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("accessToken")?.value;

        const res = await fetch(`${BASE_URL}/api/v1${path}`, {
            method: init.method ?? "GET",
            headers: {
                "Content-Type": "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                Cookie: cookieStore.toString(),
            },
            ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
            cache: "no-store",
            // Backend hang korle UI ononto spinner-e atke thakbe na:
            // 15s por clear error, optimistic UI rollback korte parbe.
            signal: AbortSignal.timeout(15_000),
        });

        const result = await res.json().catch(() => null);

        if (!res.ok || !result || result.success === false) {
            return {
                data: null,
                status: res.status,
                error:
                    result?.message ||
                    result?.error ||
                    (res.status === 401
                        ? "Please log in to continue."
                        : `Request failed (${res.status}). Please try again.`),
            };
        }

        return { data: result?.data ?? result, error: null, status: res.status };
    } catch {
        return {
            data: null,
            status: 0,
            error: "Could not reach the server. Please check your connection and try again.",
        };
    }
}
