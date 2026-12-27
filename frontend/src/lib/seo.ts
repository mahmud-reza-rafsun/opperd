// SEO constants — site-er canonical domain, title/description ek jaygay,
// jeno layout, sitemap, robots, OG sob ek-i tothyo use kore.
export const SITE_URL = "https://opperd.com";
export const SITE_NAME = "Opperd";
export const SITE_TITLE = "Opperd — Buy and Sell Marketplace in Bangladesh";
export const SITE_DESCRIPTION =
    "Opperd is a Bangladeshi marketplace to buy and sell new and second-hand products. Browse electronics, fashion, furniture and more, or sell your own items easily.";
export const SITE_OG_IMAGE = "/opperd-logo.png";

// Lomba description meta tag-er jonno chhoto kore kata (word majhkhane na kete).
export function truncateForMeta(text: string, max = 160): string {
    const clean = text.replace(/\s+/g, " ").trim();
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max - 1);
    const lastSpace = cut.lastIndexOf(" ");
    return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}
