// hooks/useSelectedLocation.ts
import { create } from "zustand";
import { useDisplayCurrency } from "@/lib/currency";
import type { SelectedLocation } from "@/lib/locations";

export type { SelectedLocation };

// Manual location localStorage-e save thake, porer bar-eo oita-i.
// Manual na thakle IP diye auto-detect kora location (scoped desh
// hole) — manual choice kokhono auto diye overwrite hobe na.
const MANUAL_KEY = "opperd-location";
const AUTO_KEY = "opperd-location-auto";

function loadSaved(key: string): SelectedLocation | null {
    if (typeof window === "undefined") return null;
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed?.country && parsed?.countryCode && parsed?.city) return parsed;
    } catch {
        // noshto data hole ignore
    }
    return null;
}

function save(key: string, location: SelectedLocation | null) {
    try {
        if (location) {
            window.localStorage.setItem(key, JSON.stringify(location));
        } else {
            window.localStorage.removeItem(key);
        }
    } catch {
        // storage na thakle shudhu state-e thakbe
    }
}

interface SelectedLocationStore {
    // Effective location — manual thakle manual, na hole auto.
    selected: SelectedLocation | null;
    manual: SelectedLocation | null;
    auto: SelectedLocation | null;
    setSelected: (location: SelectedLocation | null) => void;
    setAuto: (location: SelectedLocation | null) => void;
}

function applyCurrency(location: SelectedLocation | null) {
    // Location-er desh onujayi display currency — Bangladesh hole
    // ৳, onno desh hole oi desher currency.
    useDisplayCurrency
        .getState()
        .setFromCountry(location?.countryCode ?? null);
}

const initialManual = loadSaved(MANUAL_KEY);
const initialAuto = loadSaved(AUTO_KEY);

export const useSelectedLocation = create<SelectedLocationStore>()((set, get) => ({
    selected: initialManual ?? initialAuto,
    manual: initialManual,
    auto: initialAuto,
    setSelected: (location) => {
        save(MANUAL_KEY, location);
        const effective = location ?? get().auto;
        set({ manual: location, selected: effective });
        applyCurrency(effective);
    },
    setAuto: (location) => {
        save(AUTO_KEY, location);
        const { manual } = get();
        const effective = manual ?? location;
        set({ auto: location, selected: effective });
        applyCurrency(effective);
    },
}));
