// Selectable location list + auto-detect mapping — manual list ar
// IP diye detect kora desh/shohor, duitai ekhan theke resolve hoy.
// Auto-detect scope: language selector-e je je desher language ache
// (Europe, Middle East, Australia, Canada, USA, UK, Bangladesh,
// China, Japan, Korea) — er baire auto set hobe na, manual cholbe.
export interface SelectedLocation {
    country: string;
    countryCode: string;
    city: string;
}

export const LOCATIONS: SelectedLocation[] = [
    { country: "Bangladesh", countryCode: "BD", city: "Pabna" },
    { country: "Bangladesh", countryCode: "BD", city: "Dhaka" },
    { country: "Bangladesh", countryCode: "BD", city: "Chattogram" },
    { country: "Bangladesh", countryCode: "BD", city: "Khulna" },
    { country: "Bangladesh", countryCode: "BD", city: "Rajshahi" },
    { country: "Bangladesh", countryCode: "BD", city: "Sylhet" },
    { country: "Germany", countryCode: "DE", city: "Berlin" },
    { country: "Germany", countryCode: "DE", city: "Munich" },
    { country: "Germany", countryCode: "DE", city: "Hamburg" },
    { country: "France", countryCode: "FR", city: "Paris" },
    { country: "Spain", countryCode: "ES", city: "Madrid" },
    { country: "Spain", countryCode: "ES", city: "Barcelona" },
    { country: "Portugal", countryCode: "PT", city: "Lisbon" },
    { country: "Italy", countryCode: "IT", city: "Rome" },
    { country: "Italy", countryCode: "IT", city: "Milan" },
    { country: "Netherlands", countryCode: "NL", city: "Amsterdam" },
    { country: "Belgium", countryCode: "BE", city: "Brussels" },
    { country: "Austria", countryCode: "AT", city: "Vienna" },
    { country: "Switzerland", countryCode: "CH", city: "Zurich" },
    { country: "Denmark", countryCode: "DK", city: "Copenhagen" },
    { country: "Norway", countryCode: "NO", city: "Oslo" },
    { country: "Sweden", countryCode: "SE", city: "Stockholm" },
    { country: "Finland", countryCode: "FI", city: "Helsinki" },
    { country: "Iceland", countryCode: "IS", city: "Reykjavik" },
    { country: "Ireland", countryCode: "IE", city: "Dublin" },
    { country: "Poland", countryCode: "PL", city: "Warsaw" },
    { country: "Czechia", countryCode: "CZ", city: "Prague" },
    { country: "Slovakia", countryCode: "SK", city: "Bratislava" },
    { country: "Hungary", countryCode: "HU", city: "Budapest" },
    { country: "Romania", countryCode: "RO", city: "Bucharest" },
    { country: "Bulgaria", countryCode: "BG", city: "Sofia" },
    { country: "Greece", countryCode: "GR", city: "Athens" },
    { country: "Croatia", countryCode: "HR", city: "Zagreb" },
    { country: "Serbia", countryCode: "RS", city: "Belgrade" },
    { country: "Bosnia and Herzegovina", countryCode: "BA", city: "Sarajevo" },
    { country: "Slovenia", countryCode: "SI", city: "Ljubljana" },
    { country: "Albania", countryCode: "AL", city: "Tirana" },
    { country: "North Macedonia", countryCode: "MK", city: "Skopje" },
    { country: "Lithuania", countryCode: "LT", city: "Vilnius" },
    { country: "Latvia", countryCode: "LV", city: "Riga" },
    { country: "Estonia", countryCode: "EE", city: "Tallinn" },
    { country: "Ukraine", countryCode: "UA", city: "Kyiv" },
    { country: "Belarus", countryCode: "BY", city: "Minsk" },
    { country: "Russia", countryCode: "RU", city: "Moscow" },
    { country: "Turkey", countryCode: "TR", city: "Istanbul" },
    { country: "Malta", countryCode: "MT", city: "Valletta" },
    { country: "Luxembourg", countryCode: "LU", city: "Luxembourg" },
    { country: "United Kingdom", countryCode: "GB", city: "London" },
    { country: "United Kingdom", countryCode: "GB", city: "Manchester" },
    { country: "United States", countryCode: "US", city: "New York" },
    { country: "United States", countryCode: "US", city: "Los Angeles" },
    { country: "Canada", countryCode: "CA", city: "Toronto" },
    { country: "Canada", countryCode: "CA", city: "Vancouver" },
    { country: "Australia", countryCode: "AU", city: "Sydney" },
    { country: "Australia", countryCode: "AU", city: "Melbourne" },
    { country: "United Arab Emirates", countryCode: "AE", city: "Dubai" },
    { country: "United Arab Emirates", countryCode: "AE", city: "Abu Dhabi" },
    { country: "Saudi Arabia", countryCode: "SA", city: "Riyadh" },
    { country: "Qatar", countryCode: "QA", city: "Doha" },
    { country: "Kuwait", countryCode: "KW", city: "Kuwait City" },
    { country: "Oman", countryCode: "OM", city: "Muscat" },
    { country: "Bahrain", countryCode: "BH", city: "Manama" },
    { country: "Jordan", countryCode: "JO", city: "Amman" },
    { country: "China", countryCode: "CN", city: "Beijing" },
    { country: "China", countryCode: "CN", city: "Shanghai" },
    { country: "Japan", countryCode: "JP", city: "Tokyo" },
    { country: "Japan", countryCode: "JP", city: "Osaka" },
    { country: "South Korea", countryCode: "KR", city: "Seoul" },
    { country: "India", countryCode: "IN", city: "Kolkata" },
];

// Default location — notun visitor-er jonno apatoto Bangladesh
// (Pabna, currency ৳). Manual select korle seta-i thakbe,
// IP auto-detect default-ke override korbe na.
export const DEFAULT_LOCATION: SelectedLocation = LOCATIONS[0];

// Auto-detect scope — language list-er deshgulo. Er baire visitor
// hole auto location set hobe na (manual select ager motoi cholbe).
export const AUTO_DETECT_COUNTRIES = new Set([
    // Europe
    "AL", "AD", "AT", "BY", "BE", "BA", "BG", "HR", "CY", "CZ", "DK",
    "EE", "FI", "FR", "DE", "GR", "HU", "IS", "IE", "IT", "XK", "LV",
    "LI", "LT", "LU", "MT", "MD", "MC", "ME", "NL", "MK", "NO", "PL",
    "PT", "RO", "SM", "RS", "SK", "SI", "ES", "SE", "CH", "UA", "GB",
    "VA", "RU", "TR",
    // Middle East (Arabic)
    "AE", "SA", "QA", "KW", "OM", "BH", "JO", "LB", "IQ", "IL", "PS",
    "YE", "SY", "EG",
    // English + Bangladesh + CJK
    "US", "CA", "AU", "BD", "CN", "TW", "HK", "JP", "KR",
]);

export function isAutoDetectCountry(countryCode: string): boolean {
    return AUTO_DETECT_COUNTRIES.has(countryCode.toUpperCase());
}

// Detect kora shohor list-e na thakle oi desher default shohor.
const DEFAULT_CITY: Record<string, string> = {
    BD: "Dhaka", DE: "Berlin", FR: "Paris", ES: "Madrid", PT: "Lisbon",
    IT: "Rome", NL: "Amsterdam", BE: "Brussels", AT: "Vienna",
    CH: "Zurich", DK: "Copenhagen", NO: "Oslo", SE: "Stockholm",
    FI: "Helsinki", IS: "Reykjavik", IE: "Dublin", PL: "Warsaw",
    CZ: "Prague", SK: "Bratislava", HU: "Budapest", RO: "Bucharest",
    BG: "Sofia", GR: "Athens", HR: "Zagreb", RS: "Belgrade",
    BA: "Sarajevo", SI: "Ljubljana", AL: "Tirana", MK: "Skopje",
    LT: "Vilnius", LV: "Riga", EE: "Tallinn", UA: "Kyiv", BY: "Minsk",
    RU: "Moscow", TR: "Istanbul", MT: "Valletta", LU: "Luxembourg",
    GB: "London", US: "New York", CA: "Toronto", AU: "Sydney",
    AE: "Dubai", SA: "Riyadh", QA: "Doha", KW: "Kuwait City",
    OM: "Muscat", BH: "Manama", JO: "Amman", CN: "Beijing",
    JP: "Tokyo", KR: "Seoul", IN: "Kolkata",
};

// IP service majhe majhe purono/onno spelling dey.
const CITY_ALIASES: Record<string, string> = {
    chittagong: "Chattogram",
    "münchen": "Munich",
    munchen: "Munich",
    dacca: "Dhaka",
    calcutta: "Kolkata",
    kiev: "Kyiv",
    wien: "Vienna",
    praha: "Prague",
    warszawa: "Warsaw",
    roma: "Rome",
    lisboa: "Lisbon",
    "köbenhavn": "Copenhagen",
    kobenhavn: "Copenhagen",
};

export function countryName(countryCode: string): string {
    try {
        return (
            new Intl.DisplayNames(["en"], { type: "region" }).of(
                countryCode.toUpperCase(),
            ) ?? countryCode.toUpperCase()
        );
    } catch {
        return countryCode.toUpperCase();
    }
}

// Detect kora country/city ke selectable location-e map kore.
// List-er shohor match hole seta, na hole detect kora shohor-i
// label hobe (currency country code diyei hobe, nearby sorting
// shohor name diyei cholbe).
export function resolveDetectedLocation(
    countryCode: string,
    city?: string | null,
    country?: string | null,
): SelectedLocation {
    const code = countryCode.toUpperCase();
    const rawCity = (city ?? "").trim();
    const alias = CITY_ALIASES[rawCity.toLowerCase()] ?? rawCity;
    const match = LOCATIONS.find(
        (loc) =>
            loc.countryCode === code &&
            loc.city.toLowerCase() === alias.toLowerCase(),
    );
    if (match) return match;
    const name = (country ?? "").trim() || countryName(code);
    if (alias) return { country: name, countryCode: code, city: alias };
    const fallbackCity = DEFAULT_CITY[code];
    if (fallbackCity) {
        return (
            LOCATIONS.find(
                (loc) => loc.countryCode === code && loc.city === fallbackCity,
            ) ?? { country: name, countryCode: code, city: fallbackCity }
        );
    }
    return { country: name, countryCode: code, city: name };
}

// IP detect fail hole browser timezone diye desh andaz — shesh fallback.
const TIMEZONE_COUNTRY: Record<string, string> = {
    "Asia/Dhaka": "BD", "Europe/Berlin": "DE", "Europe/Paris": "FR",
    "Europe/Madrid": "ES", "Europe/Lisbon": "PT", "Europe/Rome": "IT",
    "Europe/Amsterdam": "NL", "Europe/Brussels": "BE",
    "Europe/Vienna": "AT", "Europe/Zurich": "CH",
    "Europe/Copenhagen": "DK", "Europe/Oslo": "NO",
    "Europe/Stockholm": "SE", "Europe/Helsinki": "FI",
    "Atlantic/Reykjavik": "IS", "Europe/Dublin": "IE",
    "Europe/Warsaw": "PL", "Europe/Prague": "CZ",
    "Europe/Bratislava": "SK", "Europe/Budapest": "HU",
    "Europe/Bucharest": "RO", "Europe/Sofia": "BG",
    "Europe/Athens": "GR", "Europe/Zagreb": "HR",
    "Europe/Belgrade": "RS", "Europe/Sarajevo": "BA",
    "Europe/Ljubljana": "SI", "Europe/Tirane": "AL",
    "Europe/Skopje": "MK", "Europe/Vilnius": "LT", "Europe/Riga": "LV",
    "Europe/Tallinn": "EE", "Europe/Kyiv": "UA", "Europe/Kiev": "UA",
    "Europe/Minsk": "BY", "Europe/Moscow": "RU",
    "Europe/Istanbul": "TR", "Europe/London": "GB",
    "America/New_York": "US", "America/Chicago": "US",
    "America/Denver": "US", "America/Los_Angeles": "US",
    "America/Toronto": "CA", "America/Vancouver": "CA",
    "Australia/Sydney": "AU", "Australia/Melbourne": "AU",
    "Asia/Dubai": "AE", "Asia/Riyadh": "SA", "Asia/Qatar": "QA",
    "Asia/Kuwait": "KW", "Asia/Muscat": "OM", "Asia/Bahrain": "BH",
    "Asia/Amman": "JO", "Asia/Shanghai": "CN", "Asia/Tokyo": "JP",
    "Asia/Seoul": "KR",
};

export function locationFromTimezone(): SelectedLocation | null {
    try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const code = TIMEZONE_COUNTRY[tz];
        if (!code || !isAutoDetectCountry(code)) return null;
        return resolveDetectedLocation(code);
    } catch {
        return null;
    }
}
