'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getProductsPage } from '@/components/actions/product.action';
import Products from '@/components/Layout/Products/Products';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ProductItem } from '@/types/products.type';
import { useSelectedLocation } from '@/hooks/useSelectedLocation';
import { useLanguage } from '@/hooks/useLanguage';

// Backend-e batch hishebe jay (scale-er jonno limit thake), kintu user
// pagination dekhe na — scroll niche gelei porer batch auto load hoy.
export const PRODUCTS_PAGE_SIZE = 12;

// IntersectionObserver ache kina — na thakle (khub purono browser)
// fallback Load more button dekhabe. Server render-e true dhore nei,
// tai hydration mismatch hoy na.
const subscribeNever = () => () => {};
const hasIntersectionObserver = () => typeof IntersectionObserver !== 'undefined';
const assumeIntersectionObserver = () => true;

export type ProductPageResult = {
    success: boolean;
    items: ProductItem[];
    page: number;
    hasMore: boolean;
    error?: string;
};

// Infinite scroll: prothom batch server theke ashe, sentinel screen-er
// kachakachi ele IntersectionObserver porer batch ene list-e jog kore.
// Search thakle page theke loadNextPage (server function) ashe, na hole
// default getProductsPage action category filter diye kaj kore.
export default function ProductListClient({
    initialItems,
    initialHasMore,
    categoryId,
    demoItems,
    searchTerm,
}: {
    initialItems: ProductItem[];
    initialHasMore: boolean;
    categoryId?: string;
    // category/search onujayi filter kora demo product — real list-er pore boshe
    demoItems?: ProductItem[];
    searchTerm?: string;
}) {
    const selected = useSelectedLocation((state) => state.selected);
    const city = selected?.city;
    const t = useLanguage((state) => state.t);
    useLanguage((state) => state.code);
    const [items, setItems] = useState<ProductItem[]>(initialItems);
    const [hasMore, setHasMore] = useState(initialHasMore);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const autoScroll = useSyncExternalStore(
        subscribeNever,
        hasIntersectionObserver,
        assumeIntersectionObserver,
    );

    const itemsRef = useRef(initialItems);
    const pageRef = useRef(1);
    const loadingRef = useRef(false);
    const hasMoreRef = useRef(initialHasMore);
    const sentinelRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

    // Location bodlale (ba prothom load-e set thakle) list kacher
    // product age sajiye prothom batch theke abar ana hoy.
    const firstCityRef = useRef<string | undefined>(undefined);
    useEffect(() => {
        if (firstCityRef.current === undefined) {
            firstCityRef.current = city ?? '';
            if (!city) return;
        } else if (firstCityRef.current === (city ?? '')) {
            return;
        } else {
            firstCityRef.current = city ?? '';
        }
        let cancelled = false;
        loadingRef.current = true;
        setLoading(true);
        getProductsPage({
            page: 1,
            limit: PRODUCTS_PAGE_SIZE,
            categoryId,
            searchTerm,
            location: city,
        })
            .then((result) => {
                if (cancelled || !result.success) return;
                itemsRef.current = result.items;
                setItems(result.items);
                pageRef.current = 1;
                setHasMore(result.hasMore && result.items.length > 0);
                setError('');
            })
            .catch(() => {})
            .finally(() => {
                if (!cancelled) {
                    loadingRef.current = false;
                    setLoading(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [city, categoryId, searchTerm]);

    const loadMore = useCallback(async () => {
        if (loadingRef.current || !hasMoreRef.current) return;
        loadingRef.current = true;
        setLoading(true);
        setError('');
        const nextPage = pageRef.current + 1;
        try {
            const result: ProductPageResult = await getProductsPage({
                page: nextPage,
                limit: PRODUCTS_PAGE_SIZE,
                categoryId,
                searchTerm,
                location: city,
            });
            if (!result.success) {
                setError(result.error || 'Failed to load more products.');
                return;
            }
            pageRef.current = Math.max(nextPage, result.page || nextPage);
            const seen = new Set(itemsRef.current.map((item) => item.id));
            const fresh = result.items.filter((item) => !seen.has(item.id));
            if (fresh.length > 0) {
                itemsRef.current = [...itemsRef.current, ...fresh];
                setItems(itemsRef.current);
            }
            // Notun item na ele (khali batch / sob duplicate) ekhanei shesh —
            // na hole observer barbar eki page chaite thakbe.
            setHasMore(result.hasMore && result.items.length > 0 && fresh.length > 0);
        } catch {
            setError('Failed to load more products. Please try again.');
        } finally {
            loadingRef.current = false;
            setLoading(false);
        }
    }, [categoryId, searchTerm, city]);

    // Sentinel viewport-er 600px kache ele porer batch agei load shuru hoy,
    // tai scroll-e atke thakte hoy na. Loading/error/hasMore bodlale
    // observer notun kore boshe — sentinel ekhono kache thakle (chhoto list,
    // boro screen) porer batch-o auto ashte thake. Error thakle auto retry
    // hoy na, user Retry chapbe.
    useEffect(() => {
        if (!hasMore || loading || error) return;
        const sentinel = sentinelRef.current;
        if (!sentinel) return;
        if (typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) void loadMore();
            },
            { rootMargin: '600px 0px' },
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [hasMore, loading, error, items.length, loadMore]);

    const showEnd = !hasMore && !loading && !error && items.length > 0;

    return (
        <div aria-busy={loading}>
            <Products products={items} withDemo demoItems={demoItems} />

            {loading && (
                <div
                    className="container mx-auto mt-4 grid grid-cols-1 gap-3 px-4 sm:grid-cols-3 sm:gap-4 sm:px-6 lg:grid-cols-4 lg:gap-6 lg:px-8"
                    aria-hidden="true"
                >
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div
                            key={index}
                            className={`flex-col gap-3 ${index >= 2 ? 'hidden sm:flex' : 'flex'}`}
                        >
                            <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-4 w-1/2" />
                            <Skeleton className="h-11 w-full" />
                            <div className="grid grid-cols-2 gap-2">
                                <Skeleton className="h-11 w-full" />
                                <Skeleton className="h-11 w-full" />
                            </div>
                        </div>
                    ))}
                </div>
            )}
            {loading && (
                <p role="status" className="sr-only">
                    Loading more products
                </p>
            )}

            {error && (
                <div className="container mx-auto mt-6 px-4 text-center sm:px-6 lg:px-8">
                    <p role="alert" className="text-sm break-words text-destructive">
                        {error}
                    </p>
                    <Button
                        type="button"
                        onClick={() => void loadMore()}
                        disabled={loading}
                        className="mt-4 h-11 min-w-36 bg-blue-600 px-6 font-medium text-white hover:bg-blue-700"
                    >
                        {t('tryAgain')}
                    </Button>
                </div>
            )}

            {!autoScroll && hasMore && !error && (
                <div className="container mx-auto mt-8 flex justify-center px-4 sm:px-6 lg:px-8">
                    <Button
                        type="button"
                        onClick={() => void loadMore()}
                        disabled={loading}
                        className="h-11 min-w-44 bg-blue-600 px-6 font-medium text-white hover:bg-blue-700"
                    >
                        {loading ? 'Loading products' : 'Load more products'}
                    </Button>
                </div>
            )}

            {showEnd && (
                <div
                    role="status"
                    className="container mx-auto mt-8 flex items-center gap-4 px-4 sm:px-6 lg:px-8"
                >
                    <span aria-hidden="true" className="h-px flex-1 bg-border" />
                    <p className="text-sm font-medium text-muted-foreground">
                        {t('seenAll')}
                    </p>
                    <span aria-hidden="true" className="h-px flex-1 bg-border" />
                </div>
            )}

            {/* Scroll ekhane pouchale porer batch load hobe */}
            <div ref={sentinelRef} aria-hidden="true" className="h-1" />
        </div>
    );
}
