"use client";

// Location onujayi buyer currency — Bangladesh hole ৳ (Tk), onno
// desh hole oi desher currency. Price convert kore dekhay ebong
// ashol charge-o buyer desher converted amount-ei hoy (BD hole
// bKash BDT, na hole Stripe buyer currency). Rate free API theke.
import { create } from "zustand";

// Country code -> currency code. Location list-er sob desh + detected
// location-e aste pare emon common desh.
export const COUNTRY_CURRENCY: Record<string, string> = {
    BD: "BDT",
    DE: "EUR", AT: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR",
    PT: "EUR", IE: "EUR", BE: "EUR", FI: "EUR", GR: "EUR", LU: "EUR",
    MT: "EUR", SK: "EUR", SI: "EUR", EE: "EUR", LV: "EUR", LT: "EUR",
    HR: "EUR", CY: "EUR",
    GB: "GBP",
    US: "USD",
    CA: "CAD",
    AU: "AUD",
    NZ: "NZD",
    AE: "AED",
    SA: "SAR",
    QA: "QAR",
    KW: "KWD",
    OM: "OMR",
    BH: "BHD",
    JO: "JOD",
    LB: "LBP",
    IQ: "IQD",
    IL: "ILS",
    PS: "ILS",
    YE: "YER",
    SY: "SYP",
    AL: "ALL",
    MK: "MKD",
    RS: "RSD",
    BA: "BAM",
    BY: "BYN",
    MD: "MDL",
    IS: "ISK",
    ME: "EUR",
    AD: "EUR",
    MC: "EUR",
    SM: "EUR",
    VA: "EUR",
    LI: "CHF",
    TW: "TWD",
    HK: "HKD",
    IN: "INR",
    PK: "PKR",
    LK: "LKR",
    NP: "NPR",
    JP: "JPY",
    CN: "CNY",
    KR: "KRW",
    SG: "SGD",
    MY: "MYR",
    TH: "THB",
    ID: "IDR",
    PH: "PHP",
    VN: "VND",
    TR: "TRY",
    CH: "CHF",
    SE: "SEK",
    NO: "NOK",
    DK: "DKK",
    PL: "PLN",
    CZ: "CZK",
    HU: "HUF",
    RO: "RON",
    BG: "BGN",
    UA: "UAH",
    RU: "RUB",
    ZA: "ZAR",
    NG: "NGN",
    KE: "KES",
    EG: "EGP",
    BR: "BRL",
    MX: "MXN",
};

// USD base fallback rate (approx, Dec 2026) — API fail holeo price
// convert hobe, page bhangbe na. Live rate ashle eta replace hoy.
const FALLBACK_RATES: Record<string, number> = {
    USD: 1, BDT: 125, EUR: 0.93, GBP: 0.78, CAD: 1.43, AUD: 1.53,
    AED: 3.67, INR: 93, JPY: 162, CNY: 7.1, KRW: 1450, SGD: 1.3,
    MYR: 4.1, THB: 32, IDR: 16700, PHP: 59, VND: 26300, TRY: 42,
    CHF: 0.8, SEK: 9.4, NOK: 10.2, DKK: 7, PLN: 3.6, CZK: 20.8,
    HUF: 330, RON: 4.7, BGN: 1.82, UAH: 42, RUB: 79, ZAR: 16.7,
    NGN: 1450, KES: 129, EGP: 47.5, BRL: 5.5, MXN: 18, NZD: 1.72,
    SAR: 3.75, QAR: 3.64, KWD: 0.31, PKR: 280, LKR: 308, NPR: 143,
    OMR: 0.38, BHD: 0.38, JOD: 0.71, LBP: 89500, IQD: 1310, ILS: 3.2,
    YER: 240, SYP: 13000, ALL: 83, MKD: 57, RSD: 109, BAM: 1.82,
    BYN: 3.3, MDL: 17, ISK: 138, TWD: 32, HKD: 7.8,
};

const LOCATION_KEY = "opperd-location";
const RATES_KEY = "opperd-rates";
const RATES_TTL_MS = 12 * 60 * 60 * 1000;

function loadDisplayCode(): string | null {
    if (typeof window === "undefined") return null;
    try {
        // Manual location age, na thakle auto-detect kora location.
        const raw =
            window.localStorage.getItem(LOCATION_KEY) ??
            window.localStorage.getItem("opperd-location-auto");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        const country = String(parsed?.countryCode || "").toUpperCase();
        return COUNTRY_CURRENCY[country] ?? null;
    } catch {
        return null;
    }
}

function loadRates(): Record<string, number> {
    if (typeof window === "undefined") return FALLBACK_RATES;
    try {
        const raw = window.localStorage.getItem(RATES_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.rates?.USD && parsed?.rates?.BDT) {
                return { ...FALLBACK_RATES, ...parsed.rates };
            }
        }
    } catch {
        // noshto cache ignore
    }
    return FALLBACK_RATES;
}

interface DisplayCurrencyStore {
    code: string | null;
    rates: Record<string, number>;
    version: number;
    setFromCountry: (countryCode: string | null) => void;
    setRates: (rates: Record<string, number>) => void;
}

export const useDisplayCurrency = create<DisplayCurrencyStore>()((set) => ({
    code: loadDisplayCode(),
    rates: loadRates(),
    version: 0,
    setFromCountry: (countryCode) => {
        const code = countryCode
            ? COUNTRY_CURRENCY[countryCode.toUpperCase()] ?? null
            : null;
        set((state) =>
            state.code === code ? state : { code, version: state.version + 1 },
        );
    },
    setRates: (rates) =>
        set((state) => ({ rates, version: state.version + 1 })),
}));

// Price dekhanor component-e eta call korle location/rate bodlale
// component abar render hoy, price sathe sathe update hoy.
export function useCurrencyVersion(): number {
    return useDisplayCurrency((state) => state.version);
}

let ratesFetchStarted = false;

// Free rate API (key lage na), 12 ghonta cache. Fail hole cache/
// fallback rate-ei cholbe.
export function ensureRates() {
    if (typeof window === "undefined" || ratesFetchStarted) return;
    ratesFetchStarted = true;
    try {
        const raw = window.localStorage.getItem(RATES_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.at && Date.now() - parsed.at < RATES_TTL_MS) return;
        }
    } catch {
        // cache pora na gele fetch hobe
    }
    fetch("https://open.er-api.com/v6/latest/USD")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
            const rates = data?.rates;
            if (!rates?.USD || !rates?.BDT) return;
            const merged = { ...FALLBACK_RATES, ...rates };
            try {
                window.localStorage.setItem(
                    RATES_KEY,
                    JSON.stringify({ at: Date.now(), rates }),
                );
            } catch {
                // storage full hole shudhu state-e thakbe
            }
            useDisplayCurrency.getState().setRates(merged);
        })
        .catch(() => {
            // offline hole fallback rate-ei price dekhabe
        });
}

if (typeof window !== "undefined") {
    ensureRates();
}

const ZERO_DECIMAL = new Set([
    "BDT", "INR", "JPY", "KRW", "VND", "IDR", "PKR", "LKR", "NPR",
    "HUF", "CLP", "ISK",
]);

export function formatCurrencyAmount(value: number, code: string): string {
    const upper = code.toUpperCase();
    const decimals = ZERO_DECIMAL.has(upper) ? 0 : 2;
    if (upper === "BDT") {
        return `৳${value.toLocaleString("en-BD", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        })}`;
    }
    try {
        return new Intl.NumberFormat("en", {
            style: "currency",
            currency: upper,
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
        }).format(value);
    } catch {
        return `${upper} ${value.toLocaleString("en", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
        })}`;
    }
}

export function convertAmount(
    value: number,
    from: string,
    to: string,
): number | null {
    const { rates } = useDisplayCurrency.getState();
    const fromRate = rates[from.toUpperCase()];
    const toRate = rates[to.toUpperCase()];
    if (!fromRate || !toRate) return null;
    return (value / fromRate) * toRate;
}

// Display price — location select thakle oi desher currency-te
// convert kore, na thakle product-er nijer currency-tei.
export function formatDisplayPrice(
    price: unknown,
    currency?: string | null,
    fallbackCurrency = "EUR",
): string {
    const value = Number(price);
    if (!Number.isFinite(value)) return "Price on request";
    const original = (currency || fallbackCurrency).toUpperCase();
    const display = useDisplayCurrency.getState().code;
    if (!display || display === original) {
        // Original currency — integer hole decimal chara sundor dekhay
        if (Number.isInteger(value) && !ZERO_DECIMAL.has(original) && original !== "BDT") {
            try {
                return new Intl.NumberFormat("en", {
                    style: "currency",
                    currency: original,
                    maximumFractionDigits: 0,
                }).format(value);
            } catch {
                return `${original} ${value}`;
            }
        }
        return formatCurrencyAmount(value, original);
    }
    const converted = convertAmount(value, original, display);
    if (converted === null) return formatCurrencyAmount(value, original);
    return formatCurrencyAmount(converted, display);
}

// Original amount (charge currency) — checkout note-er jonno.
export function formatOriginalPrice(
    price: unknown,
    currency?: string | null,
    fallbackCurrency = "EUR",
): string {
    const value = Number(price);
    if (!Number.isFinite(value)) return "Price on request";
    return formatCurrencyAmount(
        value,
        (currency || fallbackCurrency).toUpperCase(),
    );
}

// Stripe ei currency charge korte pare na — tokhon USD converted.
// Backend currency.ts er sathe ek-i list.
const STRIPE_UNSUPPORTED = new Set([
    "BDT", "IQD", "LBP", "SYP", "YER", "BYN", "MDL", "MKD", "RSD",
    "BAM", "ALL", "PKR", "LKR", "NPR", "NGN", "KES", "UAH", "RUB",
]);

export function chargeCurrencyForBuyer(buyerCurrency: string): string {
    const code = buyerCurrency.toUpperCase();
    return code === "BDT" ? "BDT" : STRIPE_UNSUPPORTED.has(code) ? "USD" : code;
}

// Stripe charge currency: buyer currency, BDT/unsupported hole USD.
// bKash charge sobsomoy BDT — duita option-i sobar jonno khola.
export function stripeChargeCurrency(buyerCurrency: string): string {
    const code = buyerCurrency.toUpperCase();
    return code === "BDT" || STRIPE_UNSUPPORTED.has(code) ? "USD" : code;
}
