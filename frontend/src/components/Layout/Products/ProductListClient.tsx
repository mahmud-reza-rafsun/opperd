'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getProductsPage } from '@/components/actions/product.action';
import Products from '@/components/Layout/Products/Products';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ProductItem } from '@/types/products.type';

export const PRODUCTS_PAGE_SIZE = 12;

// Load-more pagination: prothom page server theke ashe, porer page gula
// API page/limit diye ana hoy.
export default function ProductListClient({
    initialItems,
    initialHasMore,
    categoryId,
}: {
    initialItems: ProductItem[];
    initialHasMore: boolean;
    categoryId?: string;
}) {
    const [items, setItems] = useState<ProductItem[]>(initialItems);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const loadMore = async () => {
        if (loading || !hasMore) return;
        setLoading(true);
        setError('');
        try {
            const result = await getProductsPage({
                page: page + 1,
                limit: PRODUCTS_PAGE_SIZE,
                categoryId,
            });
            if (!result.success) {
                setError(result.error || 'Failed to load more products.');
                return;
            }
            setItems((current) => {
                const seen = new Set(current.map((item) => item.id));
                return [...current, ...result.items.filter((item: ProductItem) => !seen.has(item.id))];
            });
            setPage(result.page);
            setHasMore(result.hasMore && result.items.length > 0);
        } catch {
            setError('Failed to load more products. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <Products products={items} withDemo />
            {loading && (
                <div className="container mx-auto mt-4 grid grid-cols-2 px-4 sm:px-6 lg:px-8 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6" aria-hidden="true">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div key={index} className="flex flex-col gap-3">
                            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                        </div>
                    ))}
                </div>
            )}
            {error && (
                <p role="alert" className="mt-6 text-center text-sm break-words text-destructive">
                    {error}
                </p>
            )}
            {hasMore && (
                <div className="container mx-auto mt-8 flex justify-center px-4 sm:px-6 lg:px-8">
                    <Button
                        type="button"
                        onClick={loadMore}
                        disabled={loading}
                        className="h-11 min-w-44 bg-blue-600 px-6 font-semibold text-white hover:bg-blue-700"
                    >
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {loading ? 'Loading...' : error ? 'Try again' : 'Load more products'}
                    </Button>
                </div>
            )}
        </div>
    );
}
