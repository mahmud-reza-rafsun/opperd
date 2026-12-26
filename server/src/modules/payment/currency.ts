// Buyer-country converted charge — business model: je desh theke
// purchase korbe, take tar desher converted amount-i pay korte hobe.
// Rate free open.er-api.com (USD base), 12 ghonta in-memory cache,
// fail hole fallback rate. Order create-er somoy rate lock hoy.
export const COUNTRY_CURRENCY: Record<string, string> = {
  BD: "BDT",
  DE: "EUR", AT: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR",
  PT: "EUR", IE: "EUR", BE: "EUR", FI: "EUR", GR: "EUR", LU: "EUR",
  MT: "EUR", SK: "EUR", SI: "EUR", EE: "EUR", LV: "EUR", LT: "EUR",
  HR: "EUR", CY: "EUR", ME: "EUR", AD: "EUR", MC: "EUR", SM: "EUR",
  VA: "EUR",
  GB: "GBP", US: "USD", CA: "CAD", AU: "AUD", NZ: "NZD",
  AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", OM: "OMR", BH: "BHD",
  JO: "JOD", LB: "LBP", IQ: "IQD", IL: "ILS", PS: "ILS", YE: "YER",
  SY: "SYP", EG: "EGP",
  AL: "ALL", MK: "MKD", RS: "RSD", BA: "BAM", BY: "BYN", MD: "MDL",
  IS: "ISK", LI: "CHF", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK",
  PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON", BG: "BGN", UA: "UAH",
  RU: "RUB", TR: "TRY",
  CN: "CNY", TW: "TWD", HK: "HKD", JP: "JPY", KR: "KRW",
  IN: "INR", PK: "PKR", LK: "LKR", NP: "NPR", SG: "SGD", MY: "MYR",
  TH: "THB", ID: "IDR", PH: "PHP", VN: "VND",
  ZA: "ZAR", NG: "NGN", KE: "KES", BR: "BRL", MX: "MXN",
};

// USD base fallback (approx) — API fail holeo charge hishab hobe.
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

// Stripe ei currency charge korte pare na — tokhon USD converted.
const STRIPE_UNSUPPORTED = new Set([
  "BDT", "IQD", "LBP", "SYP", "YER", "BYN", "MDL", "MKD", "RSD",
  "BAM", "ALL", "PKR", "LKR", "NPR", "NGN", "KES", "UAH", "RUB",
]);

const ZERO_DECIMAL_CHARGE = new Set([
  "BDT", "JPY", "KRW", "VND", "IDR", "HUF", "ISK", "CLP", "UGX",
]);

export const buyerCurrencyForCountry = (
  countryCode?: string | null,
): string | null => {
  if (!countryCode) return null;
  return COUNTRY_CURRENCY[countryCode.trim().toUpperCase()] ?? null;
};

// Sob payment option sobar jonno khola: bKash hole charge sobsomoy
// converted BDT (international bKash user-o), Stripe hole buyer
// currency, BDT/unsupported hole USD converted.
export const chargeCurrencyForBuyer = (buyerCurrency: string): string =>
  buyerCurrency === "BDT"
    ? "BDT"
    : STRIPE_UNSUPPORTED.has(buyerCurrency)
      ? "USD"
      : buyerCurrency;

export const stripeChargeCurrency = (buyerCurrency: string): string => {
  const code = buyerCurrency.toUpperCase();
  return code === "BDT" || STRIPE_UNSUPPORTED.has(code) ? "USD" : code;
};

let ratesCache: { rates: Record<string, number>; at: number } | null = null;
const RATES_TTL_MS = 12 * 60 * 60 * 1000;

export const getRates = async (): Promise<Record<string, number>> => {
  if (ratesCache && Date.now() - ratesCache.at < RATES_TTL_MS) {
    return ratesCache.rates;
  }
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(5000),
    });
    const data = res.ok ? ((await res.json()) as { rates?: Record<string, number> }) : null;
    if (data?.rates?.USD && data.rates.BDT) {
      ratesCache = { rates: { ...FALLBACK_RATES, ...data.rates }, at: Date.now() };
      return ratesCache.rates;
    }
  } catch {
    // offline hole fallback rate-ei cholbe
  }
  return FALLBACK_RATES;
};

export interface ConvertedCharge {
  amount: number;
  currency: string;
  // 1 unit product currency = rate unit charge currency
  rate: number;
}

// Product currency total -> buyer charge currency amount.
// Same currency hole rate 1, amount oporibortito.
export const convertChargeTo = async (
  total: number,
  fromCurrency: string,
  targetCurrency: string,
): Promise<ConvertedCharge> => {
  const currency = targetCurrency.toUpperCase();
  const from = fromCurrency.toUpperCase();
  if (currency === from) return { amount: total, currency, rate: 1 };
  const rates = await getRates();
  const fromRate = rates[from];
  const toRate = rates[currency];
  if (!fromRate || !toRate) {
    // Rate na mille vul charge na — product currency-tei fallback
    // (BDT hole bKash, na hole Stripe oi currency-tei).
    return { amount: total, currency: from, rate: 1 };
  }
  const rate = toRate / fromRate;
  const raw = total * rate;
  const amount = ZERO_DECIMAL_CHARGE.has(currency)
    ? Math.round(raw)
    : Math.round(raw * 100) / 100;
  return { amount, currency, rate };
};

export const convertCharge = async (
  total: number,
  fromCurrency: string,
  buyerCurrency: string,
): Promise<ConvertedCharge> =>
  convertChargeTo(total, fromCurrency, chargeCurrencyForBuyer(buyerCurrency));
