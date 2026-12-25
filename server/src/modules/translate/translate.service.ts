import { createHash } from "crypto";
import { prisma } from "../../database/prisma";

// Full website translation — product title/description, dashboard,
// policy, toast: shob text ei endpoint diye translate hoy.
// Engine: Google translate (gtx, key lage na, source auto-detect).
// Ekbar translate hole DB cache-e thake, porer bar instant.

const ALLOWED = new Set([
    "en", "bn", "de", "fr", "es", "pt", "it", "nl", "da", "no", "sv",
    "fi", "is", "ga", "cy", "pl", "cs", "sk", "hu", "ro", "bg", "el",
    "hr", "sr", "bs", "sl", "sq", "mk", "lt", "lv", "et", "uk", "be",
    "ru", "tr", "ca", "eu", "gl", "mt", "lb", "zh", "ja", "ko", "ar",
]);

// Google-er code kichu jaygay alada
const GOOGLE_CODE: Record<string, string> = {
    zh: "zh-CN",
    no: "no",
    lb: "lb",
    eu: "eu",
    gl: "gl",
    mt: "mt",
    ga: "ga",
    cy: "cy",
};

const hashOf = (text: string) =>
    createHash("sha256").update(text).digest("hex");

async function googleTranslate(
    text: string,
    target: string,
): Promise<string | null> {
    try {
        const body = new URLSearchParams({
            client: "gtx",
            sl: "auto",
            tl: GOOGLE_CODE[target] ?? target,
            dt: "t",
            q: text,
        });
        const res = await fetch(
            "https://translate.googleapis.com/translate_a/single",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body,
                signal: AbortSignal.timeout(8000),
            },
        );
        if (!res.ok) return null;
        const data = (await res.json()) as unknown;
        if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
        // Source ar target eki hole original-i thakbe
        const detected = typeof data[2] === "string" ? data[2] : "";
        if (detected === target) return text;
        const joined = (data[0] as unknown[])
            .map((seg) =>
                Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : "",
            )
            .join("");
        return joined.trim() ? joined : null;
    } catch {
        return null;
    }
}

// Fallback: MyMemory (free, key lage na). Source dhore ni English —
// beshir bhag content English; quota sesh hole warning text ashe,
// seta reject kore original-i dekhai.
async function myMemoryTranslate(
    text: string,
    target: string,
): Promise<string | null> {
    try {
        const url =
            "https://api.mymemory.translated.net/get?q=" +
            encodeURIComponent(text.slice(0, 500)) +
            "&langpair=en|" +
            encodeURIComponent(target);
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) return null;
        const data = (await res.json()) as {
            responseData?: { translatedText?: string };
        };
        const out = data.responseData?.translatedText ?? "";
        if (!out.trim() || out.includes("MYMEMORY WARNING")) return null;
        return out;
    } catch {
        return null;
    }
}

async function translateOne(
    text: string,
    target: string,
): Promise<string | null> {
    return (
        (await googleTranslate(text, target)) ??
        (await myMemoryTranslate(text, target))
    );
}

const translateBatch = async (texts: string[], target: string) => {
    if (!ALLOWED.has(target)) {
        throw new Error("Unsupported language");
    }
    const clean = texts.map((t) => t.slice(0, 5000));

    const hashes = clean.map(hashOf);
    const cached = await prisma.translationCache
        .findMany({
            where: { lang: target, hash: { in: [...new Set(hashes)] } },
            select: { hash: true, translated: true },
        })
        .catch(() => []);
    const cacheMap = new Map(cached.map((row) => [row.hash, row.translated]));

    const results: (string | null)[] = clean.map(
        (_, i) => cacheMap.get(hashes[i]) ?? null,
    );

    // Cache miss gula parallel, concurrency 6
    const missing = [...new Set(clean.filter((_, i) => results[i] === null))];
    let cursor = 0;
    const fresh = new Map<string, string>();
    const worker = async () => {
        while (cursor < missing.length) {
            const text = missing[cursor++];
            const translated = await translateOne(text, target);
            if (translated !== null) fresh.set(text, translated);
        }
    };
    await Promise.all(
        Array.from({ length: Math.min(6, missing.length) }, worker),
    );

    // Fresh gula cache-e rakhi (fail holeo response atke na)
    if (fresh.size) {
        await prisma.translationCache
            .createMany({
                data: [...fresh.entries()].map(([text, translated]) => ({
                    hash: hashOf(text),
                    lang: target,
                    translated,
                })),
                skipDuplicates: true,
            })
            .catch(() => undefined);
    }

    return clean.map((text, i) => results[i] ?? fresh.get(text) ?? text);
};

export const translateService = { translateBatch };
