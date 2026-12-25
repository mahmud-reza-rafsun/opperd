'use client';

// Sob jaygay (homepage, all products, category, search) eki feed-style
// card — card-er kaj ProductCard-e, ekhane shudhu list merge + grid.
// Location set thakle kacher product age ashe (nearby first), baki
// pore — kichu hide hoy na. Homepage-e location thakle backend theke
// location-sorted list ene bosai, jate prothom batch-er baire thaka
// kacher product-o age aste pare.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, PackageSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ProductItem } from '@/types/products.type';
import { demoProducts } from '@/data/demo-products';
import { useSelectedLocation } from '@/hooks/useSelectedLocation';
import { useLanguage } from '@/hooks/useLanguage';
import { env } from '@/lib/env';
import ProductCard from './ProductCard';

type ProductsProps = {
    products: ProductItem[] | { data?: ProductItem[] } | null | undefined;
    // true hole real product-er pore demo/show card boshe (site bhora dekhanor jonno)
    withDemo?: boolean;
    // category/search onujayi filter kora demo list dile setai boshe, sob demo na
    demoItems?: ProductItem[];
    // homepage theke true: location set hole backend location-sorted
    // list refetch kore (category page-e na, sekhane filter noshto hobe)
    refetchWithLocation?: boolean;
};

function matchesCity(product: ProductItem, city: string) {
    return (product.location ?? '').toLowerCase().includes(city.toLowerCase());
}

export default function Products({
    products,
    withDemo = false,
    demoItems,
    refetchWithLocation = false,
}: ProductsProps) {
    const selected = useSelectedLocation((state) => state.selected);
    const t = useLanguage((state) => state.t);
    useLanguage((state) => state.code);
    const [nearbyList, setNearbyList] = useState<ProductItem[] | null>(null);

    const city = selected?.city;

    useEffect(() => {
        if (!refetchWithLocation || !city) {
            setNearbyList(null);
            return;
        }
        let cancelled = false;
        fetch(
            `${env.NEXT_PUBLIC_BACKEND_URL}/api/v1/products?location=${encodeURIComponent(city)}&limit=20`,
        )
            .then((res) => (res.ok ? res.json() : null))
            .then((result) => {
                if (cancelled) return;
                const items = Array.isArray(result?.data) ? result.data : null;
                if (items && items.length > 0) setNearbyList(items);
            })
            .catch(() => {
                // refetch fail hole server list-i thakbe, client sort cholbe
            });
        return () => {
            cancelled = true;
        };
    }, [refetchWithLocation, city]);

    const serverList: ProductItem[] = Array.isArray(products)
        ? products
        : products?.data && Array.isArray(products.data)
          ? products.data
          : [];
    const realList = nearbyList ?? serverList;
    const merged = withDemo ? [...realList, ...(demoItems ?? demoProducts)] : realList;
    // eki product duibar ashle (real + demo / load more) ekbar-i show korbe
    const deduped = merged.filter(
        (product, index) => merged.findIndex((item) => item.id === product.id) === index,
    );
    // Location set thakle match kora product age, baki order thik rekhe pore
    const productList = city
        ? [
              ...deduped.filter((product) => matchesCity(product, city)),
              ...deduped.filter((product) => !matchesCity(product, city)),
          ]
        : deduped;
    const nearCount = city
        ? deduped.filter((product) => matchesCity(product, city)).length
        : 0;

    if (productList.length === 0) {
        return (
            <div className="px-4 py-12 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
                    <PackageSearch className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-4 font-medium">{t('noProducts')}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                    Try another category, or be the first to sell here.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <Button asChild className="h-11 bg-blue-600 px-5 font-medium text-white hover:bg-blue-700">
                        <Link href="/products">{t('viewAll')}</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 px-5 font-medium">
                        <Link href="/sell">{t('sellProduct')}</Link>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            {city && nearCount > 0 && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {t('nearYou')} · {city}
                </p>
            )}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
                {productList.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </div>
    );
}
