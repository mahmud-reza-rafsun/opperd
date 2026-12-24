// Opperd seed: admin user + category + demo product DB-te post kore.
// Idempotent — fixed id diye upsert, barbar chalale duplicate hobe na.
// Chalano: DATABASE_URL set kore server folder theke `bun run seed`
// Ek jaygay post hole homepage, all products, category — sob jaygay show korbe,
// karon frontend sob jaygay ek-i product API theke data ney.
import { prisma } from '../src/database/prisma';

const img = (id: string) =>
    `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`;

const ADMIN_ID = 'opperd-admin';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@opperd.com';

const categories = [
    { id: 'demo-cat-electronics', name: 'Electronics', slug: 'electronics', image: img('photo-1498049794561-7780e7231661') },
    { id: 'demo-cat-furniture', name: 'Furniture', slug: 'furniture', image: img('photo-1555041469-a586c61ea9bc') },
    { id: 'demo-cat-vehicles', name: 'Vehicles', slug: 'vehicles', image: img('photo-1503376780353-7e6692767b70') },
    { id: 'demo-cat-fashion', name: 'Fashion', slug: 'fashion', image: img('photo-1445205170230-053b83016050') },
    { id: 'demo-cat-home', name: 'Home', slug: 'home', image: img('photo-1484154218962-a197022b5858') },
    { id: 'demo-cat-sports', name: 'Sports', slug: 'sports', image: img('photo-1461896836934-ffe607ba8211') },
    { id: 'demo-cat-baby', name: 'Baby & Kids', slug: 'baby-kids', image: img('photo-1519689680058-324335c77eba') },
    { id: 'demo-cat-music', name: 'Music', slug: 'music', image: img('photo-1511379938547-c1f69419868d') },
];

const products = [
    { id: 'demo-iphone-12', productTitle: 'iPhone 12 (128GB) — Battery Health 89%', description: 'Used for one year, no scratches, box and cable included.', price: 349, categoryId: 'demo-cat-electronics', productCondition: 'LIKE_NEW' as const, location: 'Berlin, Germany', image: img('photo-1607936854279-55e8a4c64888') },
    { id: 'demo-macbook-air', productTitle: 'MacBook Air M1 (256GB, 8GB RAM)', description: 'Perfect for study and office work. Charger included.', price: 549, categoryId: 'demo-cat-electronics', productCondition: 'GOOD' as const, location: 'Munich, Germany', image: img('photo-1517336714731-489689fd1ca8') },
    { id: 'demo-sofa', productTitle: '3-Seater Fabric Sofa — Grey', description: 'Comfortable sofa from a smoke-free home, pickup only.', price: 180, categoryId: 'demo-cat-furniture', productCondition: 'GOOD' as const, location: 'Hamburg, Germany', image: img('photo-1555041469-a586c61ea9bc') },
    { id: 'demo-bicycle', productTitle: 'City Bicycle 28 inch — 7 Gears', description: 'Recently serviced, new brake pads, ready to ride.', price: 145, categoryId: 'demo-cat-sports', productCondition: 'GOOD' as const, location: 'Cologne, Germany', image: img('photo-1485965120184-e220f721d03e') },
    { id: 'demo-headphones', productTitle: 'Sony WH-1000XM4 Wireless Headphones', description: 'Noise cancelling works perfectly, case included.', price: 159, categoryId: 'demo-cat-electronics', productCondition: 'LIKE_NEW' as const, location: 'Frankfurt, Germany', image: img('photo-1505740420928-5e560c06d30e') },
    { id: 'demo-dining-table', productTitle: 'Wooden Dining Table with 4 Chairs', description: 'Solid wood set, minor signs of use, very sturdy.', price: 220, categoryId: 'demo-cat-furniture', productCondition: 'FAIR' as const, location: 'Stuttgart, Germany', image: img('photo-1577140917170-285929fb55b7') },
    { id: 'demo-camera', productTitle: 'Canon EOS M50 Mirrorless Camera + Lens', description: 'Great for photos and video, shutter count under 10k.', price: 420, categoryId: 'demo-cat-electronics', productCondition: 'LIKE_NEW' as const, location: 'Berlin, Germany', image: img('photo-1516035069371-29a1b244cc32') },
    { id: 'demo-jacket', productTitle: "Men's Winter Jacket — Size L", description: 'Worn one season only, freshly washed.', price: 45, categoryId: 'demo-cat-fashion', productCondition: 'GOOD' as const, location: 'Dortmund, Germany', image: img('photo-1551028719-00167b16eac5') },
    { id: 'demo-gaming-pc', productTitle: 'Gaming PC — Ryzen 5, RTX 3060, 16GB RAM', description: 'Runs modern games smoothly, SSD 1TB included.', price: 699, categoryId: 'demo-cat-electronics', productCondition: 'GOOD' as const, location: 'Leipzig, Germany', image: img('photo-1587831990711-23ca6441447b') },
    { id: 'demo-baby-stroller', productTitle: 'Baby Stroller — Foldable, Lightweight', description: 'Clean and fully working, suitable from birth.', price: 85, categoryId: 'demo-cat-baby', productCondition: 'GOOD' as const, location: 'Hanover, Germany', image: img('photo-1591348278863-a8fb3887e2aa') },
    { id: 'demo-guitar', productTitle: 'Acoustic Guitar — Beginner Friendly', description: 'New strings fitted, soft case and tuner included.', price: 95, categoryId: 'demo-cat-music', productCondition: 'GOOD' as const, location: 'Bremen, Germany', image: img('photo-1510915361894-db8b60106cb1') },
    { id: 'demo-office-chair', productTitle: 'Ergonomic Office Chair — Adjustable', description: 'Height and armrest adjustable, very comfortable.', price: 75, categoryId: 'demo-cat-furniture', productCondition: 'LIKE_NEW' as const, location: 'Dresden, Germany', image: img('photo-1505797149-35ebcb05a6fd') },
];

async function main() {
    if (!process.env.DATABASE_URL) {
        console.error('DATABASE_URL set nei — age env bosao, tarpor `bun run seed` chalao.');
        process.exit(1);
    }
    console.log('Seeding Opperd: admin + categories + products...');

    // Admin user — post korar privilege admin-er kache thake
    const admin = await prisma.user.upsert({
        where: { email: ADMIN_EMAIL },
        update: { role: 'SUPER_ADMIN', status: 'ACTIVE', isDeleted: false },
        create: {
            id: ADMIN_ID,
            name: 'Opperd Admin',
            email: ADMIN_EMAIL,
            emailVerified: true,
            role: 'SUPER_ADMIN',
            status: 'ACTIVE',
        },
    });
    console.log(`Admin ready: ${admin.email} (${admin.role})`);

    for (const category of categories) {
        await prisma.category.upsert({
            where: { id: category.id },
            update: { name: category.name, slug: category.slug, image: category.image, isActive: true },
            create: category,
        });
        console.log(`Category: ${category.name}`);
    }

    for (const product of products) {
        const { image, ...rest } = product;
        const data = {
            ...rest,
            sellerId: admin.id,
            thumbnail: image,
            images: JSON.stringify([image]),
            tags: ['second-hand'],
            currency: 'EUR' as const,
            listingType: 'SELL' as const,
            deliveryDays: 3,
            status: 'ACTIVE' as const,
            isDeleted: false,
        };
        await prisma.product.upsert({
            where: { id: product.id },
            update: data,
            create: data,
        });
        console.log(`Product posted: ${product.productTitle}`);
    }

    console.log('Seed done — homepage, all products, category sob jaygay show korbe.');
}

main()
    .catch((e) => {
        console.error('Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
