import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { productService } from "@/service/product.service";
import { categoryService } from "@/service/category.service";

type SitemapEntry = MetadataRoute.Sitemap[number];

// Backend API fail holeo sitemap bhangbe na — static page gula diyei
// valid sitemap thakbe, product/category pore abar ashbe.
async function getCategoryEntries(): Promise<SitemapEntry[]> {
    try {
        const response = await categoryService.getAllCategories();
        const raw = response?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        return list
            .filter((category: any) => category?.id && category?.isActive !== false)
            .map((category: any) => ({
                url: `${SITE_URL}/product-category/${category.id}`,
                lastModified: category.updatedAt ? new Date(category.updatedAt) : undefined,
                changeFrequency: "weekly" as const,
                priority: 0.7,
            }));
    } catch {
        return [];
    }
}

async function getProductEntries(): Promise<SitemapEntry[]> {
    const entries: SitemapEntry[] = [];
    try {
        // Backend page-e sorboccho 100 product dey; 10 page porjonto
        // (1000 product) sitemap-e neya hobe. Demo product API-te nai,
        // tai sitemap-eo dhukbe na.
        for (let page = 1; page <= 10; page += 1) {
            const response = await productService.getAllProducts({ page, limit: 100 });
            const raw = response?.data;
            const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
            if (!Array.isArray(list) || list.length === 0) break;
            for (const product of list) {
                if (!product?.id || product?.isDeleted) continue;
                if (product?.status && product.status !== "ACTIVE") continue;
                entries.push({
                    url: `${SITE_URL}/products/${product.id}`,
                    lastModified: product.updatedAt ? new Date(product.updatedAt) : undefined,
                    changeFrequency: "weekly",
                    priority: 0.8,
                });
            }
            const totalPages = raw?.meta?.totalPages;
            if (typeof totalPages === "number" && page >= totalPages) break;
            if (list.length < 100) break;
        }
    } catch {
        // Ja pawa geche tai thakbe; static ongsho diye sitemap valid thakbe.
    }
    return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const staticEntries: SitemapEntry[] = [
        { url: SITE_URL, changeFrequency: "daily", priority: 1 },
        { url: `${SITE_URL}/products`, changeFrequency: "daily", priority: 0.9 },
        { url: `${SITE_URL}/sell`, changeFrequency: "weekly", priority: 0.6 },
    ];

    const [categories, products] = await Promise.all([
        getCategoryEntries(),
        getProductEntries(),
    ]);

    return [...staticEntries, ...categories, ...products];
}
