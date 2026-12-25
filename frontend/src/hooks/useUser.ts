"use client";

import { User } from "@/types/user.type";
import { useState, useEffect, useCallback } from "react";

// Shared cache: Navbar, MobileBottomNav, TopBarMenu, SellProduct —
// sobai useUser() call kore. Age protteke alada fetch korto ar
// prottek mount-e loading=true diye nav flicker hoto (login button
// flash). Ekhon ekta in-flight fetch sobai share kore, cache thakle
// instant render hoy, pichone background-e revalidate hoy.
interface UserCache {
    user: User | null;
    fetchedAt: number;
}

let cache: UserCache | null = null;
let inFlight: Promise<User | null> | null = null;
const listeners = new Set<(user: User | null) => void>();

// Cache 5 second-er beshi purono hole background-e fresh ano
// (login/logout-er por nav jeno beshikhon stale na thake),
// kintu render kokhonoi fetch-er jonno atke thakbe na.
const STALE_MS = 5_000;

async function fetchUserShared(): Promise<User | null> {
    if (inFlight) return inFlight;
    inFlight = (async () => {
        try {
            const response = await fetch("/api/user", { cache: "no-store" });
            if (!response.ok) {
                // 401 = logged out, eta cache kora jay.
                // Onno error-e purono cache-i thakuk, flicker hobe na.
                if (response.status === 401) {
                    cache = { user: null, fetchedAt: Date.now() };
                    listeners.forEach((fn) => fn(null));
                    return null;
                }
                return cache?.user ?? null;
            }
            const data = await response.json().catch(() => null);
            const user = (data?.data || data || null) as User | null;
            cache = { user, fetchedAt: Date.now() };
            listeners.forEach((fn) => fn(user));
            return user;
        } catch {
            return cache?.user ?? null;
        } finally {
            inFlight = null;
        }
    })();
    return inFlight;
}

// Login/logout-er por UI chaile sathe sathe cache clear korte parbe.
export function invalidateUserCache() {
    cache = null;
    void fetchUserShared();
}

export function useUser() {
    const [user, setUser] = useState<User | null>(cache?.user ?? null);
    // Cache thakle loading dekhabe na — instant.
    const [loading, setLoading] = useState<boolean>(cache === null);
    const [error] = useState<string | null>(null);

    const refetch = useCallback(async () => {
        const fresh = await fetchUserShared();
        setUser(fresh);
        setLoading(false);
    }, []);

    useEffect(() => {
        const listener = (next: User | null) => {
            setUser(next);
            setLoading(false);
        };
        listeners.add(listener);

        if (cache === null) {
            void fetchUserShared().then((fresh) => {
                setUser(fresh);
                setLoading(false);
            });
        } else {
            setUser(cache.user);
            setLoading(false);
            if (Date.now() - cache.fetchedAt > STALE_MS) {
                void fetchUserShared();
            }
        }

        // Tab-e ferot ele stale hole background refresh
        const onFocus = () => {
            if (!cache || Date.now() - cache.fetchedAt > STALE_MS) {
                void fetchUserShared();
            }
        };
        window.addEventListener("focus", onFocus);
        return () => {
            listeners.delete(listener);
            window.removeEventListener("focus", onFocus);
        };
    }, []);

    return { user, loading, error, refetch };
}
