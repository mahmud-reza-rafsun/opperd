import { createHash } from "crypto";

// Fake order dhorar phone check: BD number normalize + fake pattern reject.
export const normalizePhone = (raw: string): string => {
  let digits = String(raw || "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+880")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("880") && digits.length === 13) digits = "0" + digits.slice(3);
  else digits = digits.replace(/^\+/, "");
  return digits;
};

const isFakePattern = (digits: string): boolean => {
  const local = digits.startsWith("0") ? digits.slice(1) : digits;
  if (/^(\d)\1+$/.test(local)) return true; // sob ek digit
  if ("0123456789".includes(local) || "9876543210".includes(local)) return true;
  if (/^(\d{2,3})\1+$/.test(local)) return true; // 1212121212 type repeat
  if (/(\d{2})\1{3,}$/.test(local)) return true; // seshe 12121212 repeat
  return false;
};

/** Valid hole normalized number, na hole null. BD hole 01[3-9]XXXXXXXX strict. */
export const validateOrderPhone = (raw: string, buyerCountryCode?: string): string | null => {
  const digits = normalizePhone(raw);
  const looksBd = buyerCountryCode?.toUpperCase() === "BD" || digits.startsWith("01") || String(raw).includes("+880");
  if (looksBd) {
    if (!/^01[3-9]\d{8}$/.test(digits)) return null;
  } else if (!/^\d{7,15}$/.test(digits)) {
    return null;
  }
  if (isFakePattern(digits)) return null;
  return digits;
};

export const deviceFingerprint = (userAgent?: string, acceptLanguage?: string): string | null => {
  if (!userAgent) return null;
  return createHash("sha256").update(`${userAgent}|${acceptLanguage || ""}`).digest("hex").slice(0, 32);
};

export type RiskLevelName = "LOW" | "MEDIUM" | "HIGH";
export const riskLevelForScore = (score: number): RiskLevelName =>
  score >= 60 ? "HIGH" : score >= 30 ? "MEDIUM" : "LOW";
