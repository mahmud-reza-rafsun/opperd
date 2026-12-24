import type { ProductItem } from "@/types/products.type";

// Demo/show card: site khali na dekhanor jonno apatoto rakha.
// Real product API theke ele segulo age ashe, demo card pore boshe.
// Real listing bere gele ei file theke demo komiye dilei hobe.
const img = (id: string) =>
    `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`;

export const demoProducts: ProductItem[] = [
    {
        id: "demo-iphone-12",
        productTitle: "iPhone 12 (128GB) — Battery Health 89%",
        description: "Used for one year, no scratches, box and cable included.",
        price: 349,
        currency: "EUR",
        images: [img("photo-1607936854279-55e8a4c64888")],
        productCondition: "LIKE_NEW",
        location: "Berlin, Germany",
        category: { id: "demo-cat-electronics", name: "Electronics" },
    },
    {
        id: "demo-macbook-air",
        productTitle: "MacBook Air M1 (256GB, 8GB RAM)",
        description: "Perfect for study and office work. Charger included.",
        price: 549,
        currency: "EUR",
        images: [img("photo-1517336714731-489689fd1ca8")],
        productCondition: "GOOD",
        location: "Munich, Germany",
        category: { id: "demo-cat-electronics", name: "Electronics" },
    },
    {
        id: "demo-sofa",
        productTitle: "3-Seater Fabric Sofa — Grey",
        description: "Comfortable sofa from a smoke-free home, pickup only.",
        price: 180,
        currency: "EUR",
        images: [img("photo-1555041469-a586c61ea9bc")],
        productCondition: "GOOD",
        location: "Hamburg, Germany",
        category: { id: "demo-cat-furniture", name: "Furniture" },
    },
    {
        id: "demo-bicycle",
        productTitle: "City Bicycle 28 inch — 7 Gears",
        description: "Recently serviced, new brake pads, ready to ride.",
        price: 145,
        currency: "EUR",
        images: [img("photo-1485965120184-e220f721d03e")],
        productCondition: "GOOD",
        location: "Cologne, Germany",
        category: { id: "demo-cat-sports", name: "Sports" },
    },
    {
        id: "demo-headphones",
        productTitle: "Sony WH-1000XM4 Wireless Headphones",
        description: "Noise cancelling works perfectly, case included.",
        price: 159,
        currency: "EUR",
        images: [img("photo-1505740420928-5e560c06d30e")],
        productCondition: "LIKE_NEW",
        location: "Frankfurt, Germany",
        category: { id: "demo-cat-electronics", name: "Electronics" },
    },
    {
        id: "demo-dining-table",
        productTitle: "Wooden Dining Table with 4 Chairs",
        description: "Solid wood set, minor signs of use, very sturdy.",
        price: 220,
        currency: "EUR",
        images: [img("photo-1577140917170-285929fb55b7")],
        productCondition: "FAIR",
        location: "Stuttgart, Germany",
        category: { id: "demo-cat-furniture", name: "Furniture" },
    },
    {
        id: "demo-camera",
        productTitle: "Canon EOS M50 Mirrorless Camera + Lens",
        description: "Great for photos and video, shutter count under 10k.",
        price: 420,
        currency: "EUR",
        images: [img("photo-1516035069371-29a1b244cc32")],
        productCondition: "LIKE_NEW",
        location: "Berlin, Germany",
        category: { id: "demo-cat-electronics", name: "Electronics" },
    },
    {
        id: "demo-jacket",
        productTitle: "Men's Winter Jacket — Size L",
        description: "Worn one season only, freshly washed.",
        price: 45,
        currency: "EUR",
        images: [img("photo-1551028719-00167b16eac5")],
        productCondition: "GOOD",
        location: "Dortmund, Germany",
        category: { id: "demo-cat-fashion", name: "Fashion" },
    },
    {
        id: "demo-gaming-pc",
        productTitle: "Gaming PC — Ryzen 5, RTX 3060, 16GB RAM",
        description: "Runs modern games smoothly, SSD 1TB included.",
        price: 699,
        currency: "EUR",
        images: [img("photo-1587831990711-23ca6441447b")],
        productCondition: "GOOD",
        location: "Leipzig, Germany",
        category: { id: "demo-cat-electronics", name: "Electronics" },
    },
    {
        id: "demo-baby-stroller",
        productTitle: "Baby Stroller — Foldable, Lightweight",
        description: "Clean and fully working, suitable from birth.",
        price: 85,
        currency: "EUR",
        images: [img("photo-1591348278863-a8fb3887e2aa")],
        productCondition: "GOOD",
        location: "Hanover, Germany",
        category: { id: "demo-cat-baby", name: "Baby & Kids" },
    },
    {
        id: "demo-guitar",
        productTitle: "Acoustic Guitar — Beginner Friendly",
        description: "New strings fitted, soft case and tuner included.",
        price: 95,
        currency: "EUR",
        images: [img("photo-1510915361894-db8b60106cb1")],
        productCondition: "GOOD",
        location: "Bremen, Germany",
        category: { id: "demo-cat-music", name: "Music" },
    },
    {
        id: "demo-office-chair",
        productTitle: "Ergonomic Office Chair — Adjustable",
        description: "Height and armrest adjustable, very comfortable.",
        price: 75,
        currency: "EUR",
        images: [img("photo-1505797149-35ebcb05a6fd")],
        productCondition: "LIKE_NEW",
        location: "Dresden, Germany",
        category: { id: "demo-cat-furniture", name: "Furniture" },
    },
];

export function isDemoProduct(id: string) {
    return id.startsWith("demo-");
}

export const demoCategories = [
    { id: "demo-cat-electronics", name: "Electronics", slug: "electronics", image: img("photo-1498049794561-7780e7231661") },
    { id: "demo-cat-furniture", name: "Furniture", slug: "furniture", image: img("photo-1555041469-a586c61ea9bc") },
    { id: "demo-cat-vehicles", name: "Vehicles", slug: "vehicles", image: img("photo-1503376780353-7e6692767b70") },
    { id: "demo-cat-fashion", name: "Fashion", slug: "fashion", image: img("photo-1445205170230-053b83016050") },
    { id: "demo-cat-home", name: "Home", slug: "home", image: img("photo-1484154218962-a197022b5858") },
    { id: "demo-cat-sports", name: "Sports", slug: "sports", image: img("photo-1461896836934-ffe607ba8211") },
    { id: "demo-cat-baby", name: "Baby & Kids", slug: "baby-kids", image: img("photo-1519689680058-324335c77eba") },
    { id: "demo-cat-music", name: "Music", slug: "music", image: img("photo-1511379938547-c1f69419868d") },
];

export function getDemoProduct(id: string): ProductItem | null {
    const product = demoProducts.find((item) => item.id === id);
    if (!product) return null;
    return {
        ...product,
        deliveryDays: 3,
        status: "ACTIVE",
        seller: { id: "demo-seller-opperd", name: "Opperd Seller" },
    };
}

const normalize = (value?: string | null) =>
    (value ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Category filter: demo category id diyeo match hobe, abar real (DB) category
// select korleo name mile gele demo product show korbe — jemon real
// "Electronics" category te demo electronics gula ashe.
export function getDemoProductsByCategory(
    categoryId?: string,
    categoryName?: string,
): ProductItem[] {
    if (!categoryId && !categoryName) return demoProducts;
    return demoProducts.filter(
        (item) =>
            item.category?.id === categoryId ||
            (!!categoryName && normalize(item.category?.name) === normalize(categoryName)),
    );
}

// Search-e demo product match: title, description, category, location —
// sob word milte hobe (jemon "iphone berlin").
export function searchDemoProducts(
    search?: string,
    categoryId?: string,
    categoryName?: string,
): ProductItem[] {
    const inCategory = getDemoProductsByCategory(categoryId, categoryName);
    const words = normalize(search).split(" ").filter(Boolean);
    if (words.length === 0) return inCategory;
    return inCategory.filter((item) => {
        const haystackWords = normalize(
            [item.productTitle, item.description, item.category?.name, item.location]
                .filter(Boolean)
                .join(" "),
        ).split(" ");
        // word-er shuru diye match — "table" jeno "comfortable"-e na mile
        return words.every((word) =>
            haystackWords.some((haystackWord) => haystackWord.startsWith(word)),
        );
    });
}
