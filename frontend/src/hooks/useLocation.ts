"use client";

// Auto-detect location — prothom visit-e (manual select na thakle)
// IP diye desh dhore location + currency set hoy. Scope: language
// list-er deshgulo; er baire auto set hobe na. Manual choice
// thakle auto kokhono overwrite kore na. Language auto bodlay na.
import { useEffect } from "react";
import {
    isAutoDetectCountry,
    locationFromTimezone,
    resolveDetectedLocation,
} from "@/lib/locations";
import { useSelectedLocation } from "@/hooks/useSelectedLocation";

let detectStarted = false;

export async function detectLocation(force = false) {
    const store = useSelectedLocation.getState();
    if (store.manual) return;
    if (detectStarted && !force) return;
    detectStarted = true;
    try {
        const response = await fetch("/api/location", { cache: "no-store" });
        if (!response.ok) throw new Error("detect failed");
        const data = await response.json();
        const code = String(data?.countryCode || "").toUpperCase();
        if (!code) throw new Error("no country");
        if (!isAutoDetectCountry(code)) {
            // Scope-er baire desh — auto set hobe na, default-i thakbe.
            store.setAuto(null);
            return;
        }
        store.setAuto(resolveDetectedLocation(code, data.city, data.country));
    } catch {
        // IP detect fail hole timezone diye andaz, tao na hole default.
        const fallback = locationFromTimezone();
        if (fallback) store.setAuto(fallback);
    }
}

export function useLocation() {
    const selected = useSelectedLocation((state) => state.selected);
    const auto = useSelectedLocation((state) => state.auto);

    useEffect(() => {
        detectLocation();
    }, []);

    return { location: selected, detected: auto };
}
