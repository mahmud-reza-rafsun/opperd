import { NextResponse, type NextRequest } from "next/server";

// Visitor-er desh/shohor auto-detect — industry standard IP
// geolocation. Age Vercel geo header (free, fast), na thakle
// client IP diye free IP API. GPS/permission lage na.
// Shudhu country/city, coordinate save hoy na.
export async function GET(request: NextRequest) {
    const headers = request.headers;
    const vercelCountry = headers.get("x-vercel-ip-country");
    if (vercelCountry) {
        const rawCity = headers.get("x-vercel-ip-city");
        return NextResponse.json({
            countryCode: vercelCountry.toUpperCase(),
            city: rawCity ? decodeURIComponent(rawCity) : null,
            source: "vercel",
        });
    }

    // Vercel header na thakle (local/onno host) client IP diye lookup.
    const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const realIp = headers.get("x-real-ip")?.trim();
    const ip = forwarded || realIp;
    try {
        const url = ip
            ? `https://ipwho.is/${encodeURIComponent(ip)}`
            : "https://ipwho.is/";
        const response = await fetch(url, {
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw new Error("Location API request failed");
        const data = await response.json();
        if (!data.success || !data.country_code) {
            throw new Error("Location detection failed");
        }
        return NextResponse.json({
            country: data.country,
            countryCode: String(data.country_code).toUpperCase(),
            city: data.city ?? null,
            source: "ip",
        });
    } catch (error) {
        console.error("Location detection error:", error);
        return NextResponse.json(
            { error: "Unable to detect location" },
            { status: 502 },
        );
    }
}
