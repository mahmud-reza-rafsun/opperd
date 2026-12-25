// hooks/useSelectedLocation.ts
import { create } from "zustand";
import { useDisplayCurrency } from "@/lib/currency";

// User three-dot menu theke location select kore — localStorage-e save
// thake, porer bar-eo oita-i dekhay. Select na korle detected location.
export interface SelectedLocation {
    country: string;
    countryCode: string;
    city: string;
}

const STORAGE_KEY = "opperd-location";

function loadSaved(): SelectedLocation | null {
    if (typeof window === "undefined") return null;
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed?.country && parsed?.countryCode && parsed?.city) return parsed;
    } catch {
        // noshto data hole ignore
    }
    return null;
}

interface SelectedLocationStore {
    selected: SelectedLocation | null;
    setSelected: (location: SelectedLocation | null) => void;
}

export const useSelectedLocation = create<SelectedLocationStore>()((set) => ({
    selected: loadSaved(),
    setSelected: (location) => {
        try {
            if (location) {
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
            } else {
                window.localStorage.removeItem(STORAGE_KEY);
            }
        } catch {
            // storage na thakle shudhu state-e thakbe
        }
        set({ selected: location });
        // Location-er desh onujayi display currency bodle jabe —
        // Bangladesh hole ৳, onno desh hole oi desher currency.
        useDisplayCurrency
            .getState()
            .setFromCountry(location?.countryCode ?? null);
    },
}));
