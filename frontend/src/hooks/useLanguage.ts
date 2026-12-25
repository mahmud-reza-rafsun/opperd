"use client";

// Language choice — localStorage-e save, sathe sathe UI bodlay.
// Arabic hole dir=rtl, bakigula ltr.
import { create } from "zustand";
import { KEYS, LANGUAGES, TRANSLATIONS, type TranslationKey } from "@/lib/i18n-data";

const STORAGE_KEY = "opperd-language";

function loadSaved(): string {
    if (typeof window === "undefined") return "en";
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved && TRANSLATIONS[saved]) return saved;
    } catch {
        // storage na thakle default English
    }
    return "en";
}

function applyDocument(code: string) {
    if (typeof document === "undefined") return;
    const lang = LANGUAGES.find((item) => item.code === code);
    document.documentElement.lang = code;
    document.documentElement.dir = lang?.rtl ? "rtl" : "ltr";
}

interface LanguageStore {
    code: string;
    setCode: (code: string) => void;
    t: (key: TranslationKey) => string;
}

export const useLanguage = create<LanguageStore>()((set, get) => ({
    code: loadSaved(),
    setCode: (code) => {
        if (!TRANSLATIONS[code]) return;
        try {
            window.localStorage.setItem(STORAGE_KEY, code);
        } catch {
            // ignore
        }
        applyDocument(code);
        set({ code });
    },
    t: (key) => {
        const index = KEYS.indexOf(key);
        return TRANSLATIONS[get().code]?.[index] ?? TRANSLATIONS.en[index] ?? key;
    },
}));

// Hook chara jaygay (toast ityadi) translate korte
export function translate(key: TranslationKey): string {
    return useLanguage.getState().t(key);
}

// Prothom load-e saved language-er dir/lang bosano
if (typeof window !== "undefined") {
    applyDocument(loadSaved());
}
