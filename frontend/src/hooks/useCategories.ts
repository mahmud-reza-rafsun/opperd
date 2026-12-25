import { categoryService } from '@/service/category.service';
import { CategoryItem } from '@/types/category.type';
import { useState, useEffect, useCallback } from 'react';

interface UseCategoriesResult {
    categories: CategoryItem[];
    loading: boolean;
    error: Error | null;
    refetch: () => Promise<void>;
}

// Shared cache + in-flight dedupe: category pray bodlay na, tai
// prottek mount-e backend-e jawa mane ojotha deri. Cache thakle
// instant render, 60s purono hole background-e revalidate.
let cache: { categories: CategoryItem[]; fetchedAt: number } | null = null;
let inFlight: Promise<CategoryItem[]> | null = null;
const listeners = new Set<(categories: CategoryItem[]) => void>();
const STALE_MS = 60_000;

async function fetchCategoriesShared(): Promise<CategoryItem[]> {
    if (inFlight) return inFlight;
    inFlight = (async () => {
        try {
            const result = await categoryService.getAllCategories();
            const rawData = result?.data ?? result;
            const finalCategories = Array.isArray(rawData) ? rawData : (rawData?.data ?? []);
            const categories = Array.isArray(finalCategories)
                ? (finalCategories as CategoryItem[])
                : [];
            // Khali/error response diye bhalo cache muche felbo na
            if (categories.length > 0 || !cache) {
                cache = { categories, fetchedAt: Date.now() };
                listeners.forEach((fn) => fn(categories));
            }
            return cache?.categories ?? categories;
        } catch {
            return cache?.categories ?? [];
        } finally {
            inFlight = null;
        }
    })();
    return inFlight;
}

export function useCategories(): UseCategoriesResult {
    const [categories, setCategories] = useState<CategoryItem[]>(cache?.categories ?? []);
    const [loading, setLoading] = useState<boolean>(cache === null);
    const [error] = useState<Error | null>(null);

    const refetch = useCallback(async () => {
        const fresh = await fetchCategoriesShared();
        setCategories(fresh);
        setLoading(false);
    }, []);

    useEffect(() => {
        const listener = (next: CategoryItem[]) => {
            setCategories(next);
            setLoading(false);
        };
        listeners.add(listener);

        if (cache === null) {
            void fetchCategoriesShared().then((fresh) => {
                setCategories(fresh);
                setLoading(false);
            });
        } else {
            setCategories(cache.categories);
            setLoading(false);
            if (Date.now() - cache.fetchedAt > STALE_MS) {
                void fetchCategoriesShared();
            }
        }
        return () => {
            listeners.delete(listener);
        };
    }, []);

    return { categories, loading, error, refetch };
}
