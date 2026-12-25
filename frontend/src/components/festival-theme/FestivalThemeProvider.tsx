"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";
import { X } from "lucide-react";
import { getFestivalThemeAction } from "@/components/actions/coupon.action";
import type { FestivalTheme } from "@/service/coupon.service";

export const FESTIVAL_THEME_STORAGE_KEY = "opperd-festival-theme";
const popupKey = (theme: FestivalTheme) => `opperd-festival-popup-${theme}`;
const bannerKey = (theme: FestivalTheme) => `opperd-festival-banner-${theme}`;

interface ThemeStyle {
    primary: string;
    primaryForeground: string;
    ring: string;
    accent: string;
    accentForeground: string;
    banner: string | null;
    bannerClass: string;
    decoration: string | null; // banner-er dui pashe + popup-e
    popupTitle: string | null;
    popupText: string | null;
    popupClass: string; // gradient card, dark/light duitatei pora jay
    popupImage: string | null; // festival-er nijer chobi, popup-er upore
}

const img = (id: string) =>
    `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

// Protita theme-er nijer color/mood. Primary majhari tone-e rakha,
// jate dark/light duitatei button text pora jay (foreground-o set hoy).
const THEMES: Record<FestivalTheme, ThemeStyle> = {
    NORMAL: {
        primary: "#0074E8", // brand blue
        primaryForeground: "oklch(0.985 0 0)",
        ring: "#0074E8",
        accent: "#E6F1FD",
        accentForeground: "#0074E8",
        banner: null,
        bannerClass: "",
        decoration: null,
        popupTitle: null,
        popupText: null,
        popupClass: "",
        popupImage: null,
    },
    EID: {
        primary: "oklch(0.5 0.14 155)", // green
        primaryForeground: "oklch(0.985 0 0)",
        ring: "oklch(0.75 0.14 85)", // gold
        accent: "oklch(0.95 0.05 95)",
        accentForeground: "oklch(0.45 0.12 155)",
        banner: "Eid Mubarak! Special Eid offers are live on Opperd.",
        bannerClass: "bg-emerald-800 text-amber-100",
        decoration: "🌙✨",
        popupTitle: "Eid Mubarak! 🌙",
        popupText: "Celebrate Eid with special offers on pre-loved finds across Opperd.",
        popupClass: "from-emerald-900 via-emerald-800 to-teal-900 text-amber-50",
        popupImage: img("photo-1564769625905-50e93615e769"),
    },
    CHRISTMAS: {
        primary: "oklch(0.52 0.2 25)", // red
        primaryForeground: "oklch(0.985 0 0)",
        ring: "oklch(0.55 0.14 150)", // green
        accent: "oklch(0.95 0.04 25)",
        accentForeground: "oklch(0.48 0.18 25)",
        banner: "Merry Christmas! Festive deals are live on Opperd.",
        bannerClass: "bg-red-800 text-green-50",
        decoration: "🎄❄️",
        popupTitle: "Merry Christmas! 🎄",
        popupText: "Festive deals are live — find a pre-loved gift for someone you love.",
        popupClass: "from-red-900 via-red-800 to-green-900 text-red-50",
        popupImage: img("photo-1512389142860-9c449e58a543"),
    },
    HALLOWEEN: {
        primary: "oklch(0.65 0.19 50)", // orange
        primaryForeground: "oklch(0.2 0.03 50)",
        ring: "oklch(0.6 0.16 300)", // purple
        accent: "oklch(0.94 0.05 60)",
        accentForeground: "oklch(0.45 0.15 45)",
        banner: "Happy Halloween! Spooky-good deals are live on Opperd.",
        bannerClass: "bg-zinc-950 text-orange-300",
        decoration: "🎃🦇",
        popupTitle: "Happy Halloween! 🎃",
        popupText: "Spooky-good deals are haunting Opperd — grab them before they vanish.",
        popupClass: "from-zinc-950 via-zinc-900 to-orange-950 text-orange-100",
        popupImage: img("photo-1509557965875-b88c97052f0e"),
    },
    BLACK_FRIDAY: {
        primary: "oklch(0.85 0.17 95)", // yellow
        primaryForeground: "oklch(0.15 0 0)", // black text, duitatei pora jay
        ring: "oklch(0.85 0.17 95)",
        accent: "oklch(0.95 0.06 95)",
        accentForeground: "oklch(0.35 0.1 80)",
        banner: "Black Friday is here! Biggest sale of the year on Opperd.",
        bannerClass: "bg-black text-yellow-300",
        decoration: "🖤⚡",
        popupTitle: "Black Friday Sale! ⚡",
        popupText: "Our biggest sale of the year is live. When it's gone, it's gone.",
        popupClass: "from-black via-zinc-900 to-zinc-800 text-yellow-200",
        popupImage: img("photo-1607083206968-13611e3d76db"),
    },
    CYBER_MONDAY: {
        primary: "oklch(0.55 0.22 285)", // purple
        primaryForeground: "oklch(0.985 0 0)",
        ring: "oklch(0.7 0.16 230)", // tech blue
        accent: "oklch(0.94 0.04 285)",
        accentForeground: "oklch(0.48 0.2 285)",
        banner: "Cyber Monday deals are live — tech finds at smart prices.",
        bannerClass: "bg-indigo-950 text-cyan-200",
        decoration: "💻⚡",
        popupTitle: "Cyber Monday! 💻",
        popupText: "Tech finds at smart prices — phones, gadgets and more, today only.",
        popupClass: "from-indigo-950 via-violet-900 to-blue-950 text-cyan-50",
        popupImage: img("photo-1496181133206-80ce9b88a853"),
    },
    NEW_YEAR: {
        primary: "oklch(0.6 0.18 300)", // violet
        primaryForeground: "oklch(0.985 0 0)",
        ring: "oklch(0.8 0.15 85)", // gold
        accent: "oklch(0.95 0.04 300)",
        accentForeground: "oklch(0.5 0.18 300)",
        banner: "Happy New Year! Fresh-year finds and offers are live on Opperd.",
        bannerClass: "bg-violet-950 text-amber-200",
        decoration: "🎆🥂",
        popupTitle: "Happy New Year! 🎆",
        popupText: "Start the year smart — fresh pre-loved finds at fresh prices.",
        popupClass: "from-violet-950 via-purple-900 to-indigo-950 text-amber-100",
        popupImage: img("photo-1492684223066-81342ee5ff30"),
    },
    VALENTINES_DAY: {
        primary: "oklch(0.6 0.22 5)", // rose red
        primaryForeground: "oklch(0.985 0 0)",
        ring: "oklch(0.75 0.16 350)", // pink
        accent: "oklch(0.96 0.03 10)",
        accentForeground: "oklch(0.52 0.2 5)",
        banner: "Valentine's Day is here — find a gift they'll love on Opperd.",
        bannerClass: "bg-rose-700 text-rose-50",
        decoration: "💝🌹",
        popupTitle: "Happy Valentine's Day! 💝",
        popupText: "A thoughtful pre-loved gift says it best. Find yours on Opperd.",
        popupClass: "from-rose-800 via-rose-700 to-pink-800 text-rose-50",
        popupImage: img("photo-1518199266791-5375a83190b7"),
    },
    EASTER: {
        primary: "oklch(0.65 0.13 160)", // pastel green
        primaryForeground: "oklch(0.25 0.05 160)",
        ring: "oklch(0.8 0.12 95)", // pastel yellow
        accent: "oklch(0.96 0.03 150)",
        accentForeground: "oklch(0.45 0.1 160)",
        banner: "Happy Easter! Spring deals have hatched on Opperd.",
        bannerClass: "bg-emerald-100 text-emerald-900",
        decoration: "🐣🌷",
        popupTitle: "Happy Easter! 🐣",
        popupText: "Spring deals have hatched — hop in and find something lovely.",
        popupClass: "from-emerald-200 via-lime-100 to-amber-100 text-emerald-950",
        popupImage: img("photo-1520763185298-1b434c919102"),
    },
    RAMADAN: {
        primary: "oklch(0.45 0.11 190)", // deep teal
        primaryForeground: "oklch(0.985 0 0)",
        ring: "oklch(0.78 0.13 85)", // gold
        accent: "oklch(0.95 0.03 190)",
        accentForeground: "oklch(0.4 0.1 190)",
        banner: "Ramadan Mubarak. Wishing you a blessed month — offers live on Opperd.",
        bannerClass: "bg-teal-950 text-amber-100",
        decoration: "🌙🕌",
        popupTitle: "Ramadan Mubarak 🌙",
        popupText: "Wishing you and your family a blessed Ramadan. Special offers are live.",
        popupClass: "from-teal-950 via-teal-900 to-emerald-950 text-amber-50",
        popupImage: img("photo-1593113598332-cd288d649433"),
    },
    DIWALI: {
        primary: "oklch(0.62 0.19 45)", // marigold orange
        primaryForeground: "oklch(0.22 0.04 45)",
        ring: "oklch(0.75 0.16 85)", // gold
        accent: "oklch(0.96 0.05 80)",
        accentForeground: "oklch(0.48 0.15 45)",
        banner: "Happy Diwali! Festival-of-lights offers are live on Opperd.",
        bannerClass: "bg-amber-900 text-amber-100",
        decoration: "🪔✨",
        popupTitle: "Happy Diwali! 🪔",
        popupText: "Light up the festival with bright finds and brighter prices.",
        popupClass: "from-amber-950 via-orange-900 to-red-950 text-amber-100",
        popupImage: img("photo-1604608672516-f1b9b1d37076"),
    },
    BOXING_DAY: {
        primary: "oklch(0.5 0.16 250)", // blue
        primaryForeground: "oklch(0.985 0 0)",
        ring: "oklch(0.6 0.2 25)", // red
        accent: "oklch(0.95 0.03 250)",
        accentForeground: "oklch(0.45 0.16 250)",
        banner: "Boxing Day sale is on — post-Christmas bargains on Opperd.",
        bannerClass: "bg-blue-900 text-red-100",
        decoration: "🎁🏷️",
        popupTitle: "Boxing Day Sale! 🎁",
        popupText: "Post-Christmas bargains are live — the best finds go first.",
        popupClass: "from-blue-950 via-blue-900 to-red-950 text-blue-50",
        popupImage: img("photo-1549465220-1a8b9238cd48"),
    },
    MOTHERS_DAY: {
        primary: "oklch(0.65 0.18 350)", // pink
        primaryForeground: "oklch(0.985 0 0)",
        ring: "oklch(0.75 0.13 330)", // lavender pink
        accent: "oklch(0.96 0.03 350)",
        accentForeground: "oklch(0.52 0.16 350)",
        banner: "Mother's Day is near — find a gift as special as she is.",
        bannerClass: "bg-pink-700 text-pink-50",
        decoration: "💐💖",
        popupTitle: "Happy Mother's Day! 💐",
        popupText: "Find a gift as special as she is, with love from Opperd.",
        popupClass: "from-pink-800 via-pink-700 to-fuchsia-800 text-pink-50",
        popupImage: img("photo-1526047932273-341f2a7631f9"),
    },
    SUMMER_SALE: {
        primary: "oklch(0.68 0.16 200)", // sky/teal
        primaryForeground: "oklch(0.22 0.05 220)",
        ring: "oklch(0.82 0.15 90)", // sunny yellow
        accent: "oklch(0.95 0.04 200)",
        accentForeground: "oklch(0.48 0.13 210)",
        banner: "Summer Sale is on! Sunny deals across Opperd.",
        bannerClass: "bg-sky-600 text-yellow-50",
        decoration: "☀️🏖️",
        popupTitle: "Summer Sale! ☀️",
        popupText: "Sunny deals are live — refresh your summer for less.",
        popupClass: "from-sky-700 via-cyan-600 to-teal-600 text-yellow-50",
        popupImage: img("photo-1507525428034-b723cf961d3e"),
    },
};

interface FestivalThemeContextValue {
    theme: FestivalTheme;
    bannerText: string | null;
    /** localStorage-e rekhe sathe sathe apply (server save AdminThemeSelect kore) */
    setThemeLocal: (theme: FestivalTheme, bannerText?: string | null) => void;
}

const FestivalThemeContext = createContext<FestivalThemeContextValue>({
    theme: "NORMAL",
    bannerText: null,
    setThemeLocal: () => {},
});

export const useFestivalTheme = () => useContext(FestivalThemeContext);

const ALL_THEMES: FestivalTheme[] = [
    "NORMAL", "EID", "CHRISTMAS", "HALLOWEEN", "BLACK_FRIDAY", "CYBER_MONDAY",
    "NEW_YEAR", "VALENTINES_DAY", "EASTER", "RAMADAN", "DIWALI", "BOXING_DAY",
    "MOTHERS_DAY", "SUMMER_SALE",
];
const isTheme = (value: string | null): value is FestivalTheme =>
    ALL_THEMES.includes(value as FestivalTheme);

/**
 * Site-wide festival theme: backend (GET /site-settings/theme) theke
 * admin-er set kora theme ney; DB/env na thakle (503) localStorage
 * fallback diye show/test kora jay. Admin theme on korlei banner,
 * color accent, decoration ar ekbar-er popup bodle jay.
 */
export default function FestivalThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setTheme] = useState<FestivalTheme>("NORMAL");
    const [bannerText, setBannerText] = useState<string | null>(null);
    const [showPopup, setShowPopup] = useState(false);
    const [bannerClosed, setBannerClosed] = useState(false);

    const setThemeLocal = useCallback(
        (next: FestivalTheme, banner?: string | null) => {
            setTheme(next);
            if (banner !== undefined) setBannerText(banner);
            try {
                localStorage.setItem(FESTIVAL_THEME_STORAGE_KEY, next);
                // Admin nije on koreche — ei browser-e popup preview dekhak
                localStorage.removeItem(popupKey(next));
                localStorage.removeItem(bannerKey(next));
            } catch {
                // storage na thakleo theme apply hobe
            }
        },
        [],
    );

    useEffect(() => {
        // Age localStorage (instant show/test), tarpor server thakle setai final
        try {
            const saved = localStorage.getItem(FESTIVAL_THEME_STORAGE_KEY);
            if (isTheme(saved)) setTheme(saved);
        } catch {}
        getFestivalThemeAction()
            .then((res) => {
                if (res.success) {
                    setTheme(res.data.festivalTheme);
                    setBannerText(res.data.bannerText);
                    try {
                        localStorage.setItem(FESTIVAL_THEME_STORAGE_KEY, res.data.festivalTheme);
                    } catch {}
                }
                // fail hole (DB/env nai) localStorage theme-i thakbe
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        const root = document.documentElement;
        const colors = THEMES[theme];
        root.dataset.festivalTheme = theme.toLowerCase();
        root.style.setProperty("--primary", colors.primary);
        root.style.setProperty("--primary-foreground", colors.primaryForeground);
        root.style.setProperty("--ring", colors.ring);
        root.style.setProperty("--accent", colors.accent);
        root.style.setProperty("--accent-foreground", colors.accentForeground);
        root.style.setProperty("--sidebar-primary", colors.primary);
        root.style.setProperty("--sidebar-primary-foreground", colors.primaryForeground);
        root.style.setProperty("--sidebar-ring", colors.ring);

        // Festival color convert: site-er sob blue (button, link, badge,
        // gradient — blue-* utility) festival color family-te chole jay.
        // Normal theme-e brand scale ager #0074E8 family-te fire ashe.
        const mix = (pct: number, other: string) =>
            `color-mix(in oklab, ${colors.primary} ${pct}%, ${other})`;
        if (theme === "NORMAL") {
            for (const shade of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
                root.style.removeProperty(`--brand-${shade}`);
            }
            for (const name of ["--border", "--input", "--sidebar-border", "--sidebar-accent", "--secondary"]) {
                root.style.removeProperty(name);
            }
        } else {
            const scale: Record<number, string> = {
                50: mix(8, "white"), 100: mix(16, "white"), 200: mix(32, "white"),
                300: mix(52, "white"), 400: mix(76, "white"),
                500: colors.primary, 600: colors.primary,
                700: mix(82, "black"), 800: mix(66, "black"),
                900: mix(50, "black"), 950: mix(36, "black"),
            };
            for (const [shade, value] of Object.entries(scale)) {
                root.style.setProperty(`--brand-${shade}`, value);
            }
            // Border/input-o festival tint — background-er sathe mix,
            // tai light/dark duitatei halka thake, chokhe lage na
            root.style.setProperty("--border", mix(22, "var(--background)"));
            root.style.setProperty("--input", mix(28, "var(--background)"));
            root.style.setProperty("--sidebar-border", mix(22, "var(--background)"));
            root.style.setProperty("--sidebar-accent", mix(14, "var(--background)"));
            root.style.setProperty("--secondary", mix(12, "var(--background)"));
        }

        // Banner close mone rakha: ei theme-er banner age close
        // kore thakle ar dekhabe na, notun festival-e abar asbe.
        try {
            setBannerClosed(Boolean(localStorage.getItem(bannerKey(theme))));
        } catch {
            setBannerClosed(false);
        }

        // Festival popup: proti theme-e visitor-ke ekbar-i
        if (theme !== "NORMAL") {
            try {
                if (!localStorage.getItem(popupKey(theme))) setShowPopup(true);
            } catch {
                setShowPopup(true);
            }
        } else {
            setShowPopup(false);
        }
    }, [theme]);

    const closeBanner = () => {
        setBannerClosed(true);
        try {
            localStorage.setItem(bannerKey(theme), "closed");
        } catch {}
    };

    const closePopup = () => {
        setShowPopup(false);
        try {
            localStorage.setItem(popupKey(theme), "seen");
        } catch {}
    };

    const style = THEMES[theme];
    const banner = bannerText || style.banner;

    return (
        <FestivalThemeContext.Provider value={{ theme, bannerText, setThemeLocal }}>
            {banner && !bannerClosed && (
                <div className={`relative px-10 py-2 text-center text-sm font-medium ${style.bannerClass}`}>
                    {style.decoration && <span aria-hidden className="mr-2">{style.decoration}</span>}
                    {banner}
                    {style.decoration && <span aria-hidden className="ml-2">{style.decoration}</span>}
                    <button
                        type="button"
                        onClick={closeBanner}
                        aria-label="Close banner"
                        className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full opacity-80 transition hover:bg-black/15 hover:opacity-100"
                    >
                        <X className="size-4" />
                    </button>
                </div>
            )}
            {children}
            {showPopup && style.popupTitle && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-label={style.popupTitle}
                    onClick={closePopup}
                >
                    <div
                        className={`relative w-full max-w-md overflow-hidden rounded-3xl bg-gradient-to-br text-center shadow-2xl ${style.popupClass}`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Festival-er chobi upore, cross icon right-top-e */}
                        {style.popupImage && (
                            <div className="relative h-44 w-full sm:h-52">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={style.popupImage}
                                    alt={style.popupTitle ?? ""}
                                    className="h-full w-full object-cover"
                                    loading="eager"
                                    onError={(e) => {
                                        e.currentTarget.parentElement?.remove();
                                    }}
                                />
                                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                            </div>
                        )}
                        <button
                            type="button"
                            onClick={closePopup}
                            aria-label="Close"
                            className="absolute right-3 top-3 z-10 rounded-full bg-black/45 p-1.5 text-white transition hover:bg-black/65"
                        >
                            <X className="size-4" />
                        </button>
                        <div className="p-8 pt-6">
                            {style.decoration && (
                                <div aria-hidden className="mb-3 text-4xl">{style.decoration}</div>
                            )}
                            <h2 className="text-2xl font-bold">{style.popupTitle}</h2>
                            <p className="mt-2 text-sm opacity-90">{style.popupText}</p>
                            <button
                                type="button"
                                onClick={closePopup}
                                className="mt-6 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-white/90"
                            >
                                Start shopping
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </FestivalThemeContext.Provider>
    );
}
