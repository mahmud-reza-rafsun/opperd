'use client';

// Suggested for you: backend recommendation score onujayi sajano
// (sell > like > click/view + recency + nearby boost).
// Location set thakle kacher product boost pay.
import { useEffect, useState } from 'react';
import type { ProductItem } from '@/types/products.type';
import { useSelectedLocation } from '@/hooks/useSelectedLocation';
import ProductCard from './ProductCard';

export default function SuggestedProducts() {
    const city = useSelectedLocation((state) => state.selected?.city);
    const [products, setProducts] = useState<ProductItem[]>([]);

    useEffect(() => {
        let cancelled = false;
        const query = new URLSearchParams({ limit: '8' });
        if (city) query.set('location', city);
        fetch(`/api/products/recommended?${query.toString()}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((result) => {
                if (cancelled) return;
                const items = Array.isArray(result?.data) ? result.data : [];
                setProducts(items);
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [city]);

    if (products.length === 0) return null;

    return (
        <section className="container mx-auto px-4 pt-6 sm:px-5 lg:px-0">
            <h2 className="text-xl font-semibold lg:text-2xl">Suggested for you</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
                {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </section>
    );
}
