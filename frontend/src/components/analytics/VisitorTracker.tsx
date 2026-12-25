"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { env } from "@/lib/env";

// Website visitor tracking: prottek public page visit backend-e record hoy,
// admin dashboard-er Visitors tab-e daily visitor dekha jay.
// Anonymous random id localStorage-e thake, personal data jay na.
// Dashboard/admin page track hoy na.
const VISITOR_KEY = "opperd-visitor-id";
const PRIVATE_PREFIXES = ["/dashboard", "/users", "/sellers", "/manage-products", "/manage-orders", "/settings", "/orders"];

function getVisitorId(): string {
    try {
        let id = window.localStorage.getItem(VISITOR_KEY);
        if (!id) {
            id = crypto.randomUUID();
            window.localStorage.setItem(VISITOR_KEY, id);
        }
        return id;
    } catch {
        return crypto.randomUUID();
    }
}

function getDevice(): "mobile" | "tablet" | "desktop" {
    const width = window.innerWidth;
    if (width < 768) return "mobile";
    if (width < 1024) return "tablet";
    return "desktop";
}

function getSavedLocation(): { country?: string; city?: string } {
    try {
        const raw = window.localStorage.getItem("opperd-location");
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return { country: parsed?.country, city: parsed?.city };
    } catch {
        return {};
    }
}

export default function VisitorTracker() {
    const pathname = usePathname();
    const lastTracked = useRef<string | null>(null);

    useEffect(() => {
        if (!pathname || lastTracked.current === pathname) return;
        if (PRIVATE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return;
        lastTracked.current = pathname;

        const { country, city } = getSavedLocation();
        fetch(`${env.NEXT_PUBLIC_BACKEND_URL}/api/v1/analytics/visit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                visitorId: getVisitorId(),
                path: pathname,
                country,
                city,
                device: getDevice(),
            }),
            keepalive: true,
        }).catch(() => {
            // Tracking fail hole website-e kono effect porbe na.
        });
    }, [pathname]);

    return null;
}
