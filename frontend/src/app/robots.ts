import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// Public page crawl hobe; dashboard/settings/orders/cart/checkout/auth/api
// search engine-e jabe na. Sitemap-er thikana ekhane deya thaklo.
export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: [
                "/dashboard",
                "/settings",
                "/manage-products",
                "/manage-orders",
                "/support",
                "/users",
                "/sellers",
                "/orders",
                "/cart",
                "/checkout",
                "/profile",
                "/login",
                "/join",
                "/forgot-password",
                "/api",
            ],
        },
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
