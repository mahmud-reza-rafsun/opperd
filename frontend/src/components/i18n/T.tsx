"use client";

// Server component thekeo translated text bosanor chhoto client tukro.
import { useLanguage } from "@/hooks/useLanguage";
import type { TranslationKey } from "@/lib/i18n-data";

export default function T({ k }: { k: TranslationKey }) {
    const t = useLanguage((state) => state.t);
    // code bodlale re-render hobe bole code-o subscribe kori
    useLanguage((state) => state.code);
    return <>{t(k)}</>;
}
