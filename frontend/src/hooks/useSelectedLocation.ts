// hooks/useSelectedLocation.ts
import { create } from "zustand";
import { useDisplayCurrency } from "@/lib/currency";
import { DEFAULT_LOCATION, type SelectedLocation } from "@/lib/locations";

export type { SelectedLocation };

// Default location Bangladesh (Pabna, ৳) — notun visitor-er jonno.
// Manual select korle seta localStorage-e save thake, porer bareo
// oita-i; manual choice kokhono auto/default diye overwrite hobe na.
// IP auto-detect load-e chole na, shudhu "Use detected location"
// click korlei detect hoye manual hisebe save hoy.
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
    // Effective location — manual thakle manual, na hole default Bangladesh.
    selected: SelectedLocation;
    manual: SelectedLocation | null;
    auto: SelectedLocation | null;
    setSelected: (location: SelectedLocation | null) => void;
    setAuto: (location: SelectedLocation | null) => void;
}

function applyCurrency(location: SelectedLocation) {
    // Location-er desh onujayi display currency — Bangladesh hole
    // ৳, onno desh hole oi desher currency.
    useDisplayCurrency.getState().setFromCountry(location.countryCode);
}

const initialManual = loadSaved(MANUAL_KEY);
const initialAuto = loadSaved(AUTO_KEY);
const initialSelected = initialManual ?? DEFAULT_LOCATION;

export const useSelectedLocation = create<SelectedLocationStore>()((set, get) => ({
    selected: initialSelected,
    manual: initialManual,
    auto: initialAuto,
    setSelected: (location) => {
        save(MANUAL_KEY, location);
        const effective = location ?? DEFAULT_LOCATION;
        set({ manual: location, selected: effective });
        applyCurrency(effective);
    },
    setAuto: (location) => {
        save(AUTO_KEY, location);
        const { manual } = get();
        const effective = manual ?? location ?? DEFAULT_LOCATION;
        set({ auto: location, selected: effective });
        applyCurrency(effective);
    },
}));

// Prothom load-ei effective location-er currency boshao — manual
// na thakle default Bangladesh, tai price ৳-te dekhabe.
if (typeof window !== "undefined") {
    applyCurrency(initialSelected);
}
