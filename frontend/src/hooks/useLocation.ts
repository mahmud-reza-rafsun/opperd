"use client";

// Default location Bangladesh (Pabna, ৳) — IP auto-detect load-e
// chole na, default-ke override korbe na. Shudhu user nije "Use
// detected location" click korle (force) IP diye desh dhore set
// hoye manual hisebe save thake. Manual choice thakle auto kokhono
// overwrite kore na. Language auto bodlay na.
import {
    isAutoDetectCountry,
    locationFromTimezone,
    resolveDetectedLocation,
} from "@/lib/locations";
import { useSelectedLocation } from "@/hooks/useSelectedLocation";

let detectStarted = false;

export async function detectLocation(force = false) {
    // Default Bangladesh thakbe — force (user-er click) chara
    // IP detect cholbe na.
    if (!force) return;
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
        // User nije cheyeche — manual hisebe save, reload-eo thakbe.
        store.setSelected(resolveDetectedLocation(code, data.city, data.country));
    } catch {
        // IP detect fail hole timezone diye andaz, tao na hole default.
        const fallback = locationFromTimezone();
        if (fallback) store.setSelected(fallback);
    }
}

export function useLocation() {
    const selected = useSelectedLocation((state) => state.selected);
    const auto = useSelectedLocation((state) => state.auto);

    return { location: selected, detected: auto };
}
