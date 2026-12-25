import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getProductsPage } from '@/components/actions/product.action';
import ProductListClient, {
    PRODUCTS_PAGE_SIZE,
    type ProductPageResult,
} from '@/components/Layout/Products/ProductListClient';
import { productService } from '@/service/product.service';
import { categoryService } from '@/service/category.service';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { CategoryItem } from '@/types/category.type';
import { demoCategories, searchDemoProducts } from '@/data/demo-products';
import CategorySelect from './CategorySelect';

export const metadata: Metadata = {
    title: 'Products | Opperd',
    description:
        'Browse products for sale on Opperd — second-hand and new items across categories, with prices and shipping info.',
};

// Search-er batch: backend list API searchTerm + categoryId + page/limit
// ekshathe support kore, tai search-eo category filter server-ei hoy ar
// infinite scroll batch hishebe ashe (age search API theke prothom 10ta-i
// asto, category filter client-e hoto).
async function fetchSearchPage(
    search: string,
    categoryId: string | undefined,
    page: number,
): Promise<ProductPageResult> {
    const response = await productService.getAllProducts({
        page,
        limit: PRODUCTS_PAGE_SIZE,
        categoryId,
        searchTerm: search,
    });
    if (response?.error || !response?.data) {
        return {
            success: false,
            items: [],
            page,
            hasMore: false,
            error: response?.error || 'Failed to load products.',
        };
    }
    const payload = response.data;
    const items = Array.isArray(payload)
        ? payload
        : Array.isArray(payload.data)
          ? payload.data
          : [];
    const totalPages = Number(payload?.meta?.totalPages);
    return {
        success: true,
        items,
        page,
        hasMore: Number.isFinite(totalPages)
            ? page < totalPages
            : items.length === PRODUCTS_PAGE_SIZE,
    };
}

async function ProductListFetcher({
    search,
    categoryId,
    categoryName,
}: {
    search?: string;
    categoryId?: string;
    categoryName?: string;
}) {
    // Demo/show product sob jaygay: search-e match korle, category filter-e
    // oi category-r demo, na hole sob 12ta. Backend error/empty holeo
    // demo diye page bhora thakbe — all products kokhonoi khali na.
    const demoItems = searchDemoProducts(search, categoryId, categoryName);

    // Demo category select korle backend-e oi id nai — real list khali dhore
    // shudhu demo dekhai, bhul error na.
    const isDemoCategory = categoryId?.startsWith('demo-cat-');

    // Prothom batch server theke; porer batch scroll-e auto load hobe
    // (ProductListClient). Backend-e page/limit thake scale-er jonno,
    // user pagination UI dekhe na.
    const result: ProductPageResult = isDemoCategory
        ? { success: true, items: [], page: 1, hasMore: false }
        : search
          ? await fetchSearchPage(search, categoryId, 1)
          : await getProductsPage({
                page: 1,
                limit: PRODUCTS_PAGE_SIZE,
                categoryId,
            });

    if (!result.success && demoItems.length === 0) {
        return <ListError message={result.error || 'Failed to load products.'} />;
    }
    if (result.items.length === 0 && demoItems.length === 0) {
        return (
            <ListEmpty
                message={
                    search
                        ? `No products found for "${search}".`
                        : categoryId
                          ? 'No products in this category yet.'
                          : 'No products found. Be the first to sell something!'
                }
                showClear={Boolean(search)}
            />
        );
    }

    // Search thakle porer batch ei server function diye ashe — search +
    // category filter closure-te bandha, client shudhu page number pathay.
    async function loadNextSearchPage(nextPage: number): Promise<ProductPageResult> {
        'use server';
        const page = Math.min(10000, Math.max(1, Math.floor(nextPage) || 1));
        return fetchSearchPage(search ?? '', categoryId, page);
    }

    return (
        <div className="pb-10">
            <ProductListClient
                key={`${search ?? ''}-${categoryId ?? 'all'}`}
                initialItems={result.items}
                initialHasMore={result.success ? result.hasMore : false}
                categoryId={categoryId}
                demoItems={demoItems}
                loadNextPage={search && !isDemoCategory ? loadNextSearchPage : undefined}
            />
        </div>
    );
}

function ListError({ message }: { message: string }) {
    return (
        <div className="px-4 py-10 text-center break-words">
            <p className="text-destructive">Failed to load products. Please try again later.</p>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
            <Button asChild variant="outline" className="mt-5 h-11 px-5">
                <Link href="/products">Retry</Link>
            </Button>
        </div>
    );
}

function ListEmpty({ message, showClear = false }: { message: string; showClear?: boolean }) {
    return (
        <div className="px-4 py-12 text-center break-words">
            <p className="font-medium">{message}</p>
            <p className="mt-1 text-sm text-muted-foreground">
                Try a different search or category.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
                {showClear && (
                    <Button asChild className="h-11 bg-blue-600 px-5 font-medium text-white hover:bg-blue-700">
                        <Link href="/products">Clear search</Link>
                    </Button>
                )}
                <Button asChild variant="outline" className="h-11 px-5 font-medium">
                    <Link href="/sell">Sell a product</Link>
                </Button>
            </div>
        </div>
    );
}

function ProductListSkeleton() {
    return (
        <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
                {Array.from({ length: 8 }).map((_, index) => (
                    <div key={index} className="flex flex-col gap-3">
                        <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-11 w-full" />
                    </div>
                ))}
            </div>
        </div>
    );
}

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<{ search?: string; category?: string }>;
}) {
    const { search, category } = await searchParams;
    const searchTerm = search?.trim() || undefined;
    // shadcn Select er 'all' sentinel = category filter nai
    const categoryId =
        category?.trim() && category.trim() !== 'all' ? category.trim() : undefined;

    const categoryResponse = await categoryService.getAllCategories();
    const rawCategories = categoryResponse?.data;
    const realCategories: CategoryItem[] = Array.isArray(rawCategories)
        ? rawCategories
        : Array.isArray(rawCategories?.data)
          ? rawCategories.data
          : [];
    // Demo category-o filter-e thakbe; real category-r name mile gele
    // duplicate na diye real-tai rakhi (demo tokhon name diye match kore).
    const categories: CategoryItem[] = [
        ...realCategories,
        ...demoCategories.filter(
            (demo) =>
                !realCategories.some(
                    (item) => item.name?.toLowerCase() === demo.name.toLowerCase(),
                ),
        ),
    ];
    const activeCategory = categories.find((item) => item.id === categoryId);

    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
                <h1 className="text-2xl font-semibold tracking-tight break-words sm:text-3xl">
                    {searchTerm
                        ? `Results for "${searchTerm}"`
                        : activeCategory
                          ? activeCategory.name
                          : 'All Products'}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                    Browse second-hand and new products listed on Opperd.
                </p>

                <form
                    action="/products"
                    method="get"
                    className="mt-6 flex w-full max-w-2xl flex-col gap-2 sm:flex-row"
                >
                    <Input
                        type="search"
                        name="search"
                        aria-label="Search products"
                        defaultValue={searchTerm ?? ''}
                        placeholder="Search products..."
                        className="h-11 min-w-0 flex-1"
                    />
                    <CategorySelect
                        categories={categories.map((item) => ({ id: item.id, name: item.name }))}
                        categoryId={categoryId}
                    />
                    <Button
                        type="submit"
                        className="h-11 shrink-0 bg-blue-600 px-4 text-white hover:bg-blue-700 sm:px-5"
                    >
                        Search
                    </Button>
                </form>
                {(searchTerm || categoryId) && (
                    <Link
                        href="/products"
                        className="mt-3 inline-flex min-h-10 items-center text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                        Clear search &amp; filters
                    </Link>
                )}
            </div>

            <Suspense
                key={`${searchTerm ?? ''}-${categoryId ?? 'all'}`}
                fallback={<ProductListSkeleton />}
            >
                <ProductListFetcher
                    search={searchTerm}
                    categoryId={categoryId}
                    categoryName={activeCategory?.name}
                />
            </Suspense>
        </main>
    );
}
