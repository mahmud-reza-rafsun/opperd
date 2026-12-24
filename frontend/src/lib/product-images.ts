// Product.images backend-e ekta string column. Multiple image thakle
// JSON array string hishebe save hoy; purono single URL / comma-separated
// value-o ekhane parse hoye jay, jate gallery/list sob jaygay kaj kore.
export function parseProductImages(
    images: unknown,
    thumbnail?: string | null,
): string[] {
    const urls: string[] = [];

    const push = (value: unknown) => {
        if (typeof value !== "string") return;
        const trimmed = value.trim();
        if (!trimmed) return;
        if (trimmed.startsWith("[")) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) {
                    parsed.forEach(push);
                    return;
                }
            } catch {
                // JSON na hole niche single URL hishebe jabe
            }
        }
        // comma-separated hole alada kori, kintu URL-er bhetore comma
        // thakte pare (cloudinary transform) — tai shudhu "http" diye
        // shuru howa ongsho diye split kori
        const parts = trimmed.split(/,(?=https?:\/\/)/);
        parts.forEach((part) => {
            const url = part.trim();
            if (url && !urls.includes(url)) urls.push(url);
        });
    };

    if (Array.isArray(images)) {
        images.forEach(push);
    } else {
        push(images);
    }
    if (urls.length === 0) push(thumbnail);
    return urls;
}

export const CONDITION_LABELS: Record<string, string> = {
    NEW: "Brand New",
    LIKE_NEW: "Like New",
    GOOD: "Good Condition",
    FAIR: "Fair / Used",
    FOR_PARTS: "For Parts",
};

export function conditionLabel(condition?: string | null): string {
    if (!condition) return "Used";
    return CONDITION_LABELS[condition] ?? condition.replace(/_/g, " ");
}

export function formatPrice(price: unknown, currency?: string | null): string {
    const value = Number(price);
    if (!Number.isFinite(value)) return "Price on request";
    const code = (currency || "EUR").toUpperCase();
    try {
        return new Intl.NumberFormat("en", {
            style: "currency",
            currency: code,
            maximumFractionDigits: value % 1 === 0 ? 0 : 2,
        }).format(value);
    } catch {
        return `${code} ${value}`;
    }
}
