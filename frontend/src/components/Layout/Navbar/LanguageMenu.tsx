"use client";

// Language selector — location icon-er thik bapashe (left-e).
// Order: language, location, dark/light switch. Border/size
// location button-er hুবহু eki.
import { useState } from "react";
import { Check, Globe, Search } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/hooks/useLanguage";
import { LANGUAGES } from "@/lib/i18n-data";

function flag(countryCode: string) {
    return countryCode
        .toUpperCase()
        .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

export default function LanguageMenu({ mobile = false }: { mobile?: boolean } = {}) {
    const code = useLanguage((state) => state.code);
    const setCode = useLanguage((state) => state.setCode);
    const t = useLanguage((state) => state.t);
    const [query, setQuery] = useState("");

    const current = LANGUAGES.find((lang) => lang.code === code);
    const filtered = LANGUAGES.filter(
        (lang) =>
            lang.name.toLowerCase().includes(query.trim().toLowerCase()) ||
            lang.code.includes(query.trim().toLowerCase()),
    );

    return (
        <DropdownMenu onOpenChange={(open) => !open && setQuery("")}>
            <DropdownMenuTrigger
                aria-label={t("language")}
                title={current ? `${t("language")}: ${current.name}` : t("language")}
                className={`${mobile ? "flex" : "hidden sm:flex"} h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-background p-2 text-zinc-500 transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:text-zinc-200 dark:hover:bg-input/50 dark:hover:text-zinc-100`}
            >
                <Globe size={20} strokeWidth={1.75} />
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                collisionPadding={8}
                data-no-translate
                className="w-60 max-w-[calc(100vw-1rem)]"
            >
                <DropdownMenuLabel>{t("language")}</DropdownMenuLabel>
                <div className="px-2 pb-2">
                    <div className="relative">
                        <Search
                            size={15}
                            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            onKeyDown={(event) => event.stopPropagation()}
                            placeholder={t("search")}
                            aria-label={t("search")}
                            className="h-9 pl-8"
                        />
                    </div>
                </div>
                <div className="max-h-72 overflow-y-auto">
                    {filtered.map((lang) => (
                        <DropdownMenuItem
                            key={lang.code}
                            className="cursor-pointer"
                            onSelect={() => setCode(lang.code)}
                        >
                            <span className="text-base leading-none">{flag(lang.flag)}</span>
                            <span className="flex-1 truncate">{lang.name}</span>
                            {lang.code === code && (
                                <Check size={16} className="text-primary" />
                            )}
                        </DropdownMenuItem>
                    ))}
                    {filtered.length === 0 && (
                        <p className="px-2 py-3 text-sm text-muted-foreground">
                            {t("noProducts")}
                        </p>
                    )}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
