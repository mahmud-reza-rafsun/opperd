import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getProductsPage } from '@/components/actions/product.action';
import ProductListClient, { PRODUCTS_PAGE_SIZE } from '@/components/Layout/Products/ProductListClient';
import Products from '@/components/Layout/Products/Products';
import { productService } from '@/service/product.service';
import { categoryService } from '@/service/category.service';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { CategoryItem } from '@/types/category.type';
import { demoCategories, searchDemoProducts } from '@/data/demo-products';

export const metadata: Metadata = {
    title: 'Products | Opperd',
    description:
        'Browse products for sale on Opperd — second-hand and new items across categories, with prices and shipping info.',
};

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

    // Search thakle search API; na hole page/limit pagination shoho list,
    // jate notun post kora product shobar age (createdAt desc) ashe.
    if (search) {
        const response = await productService.searchProducts({ searchTerm: search });
        const data = response?.data;
        const items = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        const filtered = categoryId
            ? items.filter(
                  (item: any) =>
                      item.categoryId === categoryId ||
                      item.category?.id === categoryId ||
                      (categoryName &&
                          item.category?.name?.toLowerCase() === categoryName.toLowerCase()),
              )
            : items;
        const merged = [...filtered, ...demoItems].filter(
            (item: any, index: number, list: any[]) =>
                list.findIndex((entry) => entry.id === item.id) === index,
        );
        if (merged.length === 0) {
            return response?.error ? (
                <ListError message={response.error} />
            ) : (
                <ListEmpty message={`No products found for "${search}".`} />
            );
        }
        return <Products products={merged} />;
    }

    // Demo category select korle backend-e oi id nai — real list khali dhore
    // shudhu demo dekhai, bhul error na.
    const isDemoCategory = categoryId?.startsWith('demo-cat-');
    const result = isDemoCategory
        ? { success: true, items: [], hasMore: false, error: undefined as string | undefined }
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
                    categoryId
                        ? 'No products in this category yet.'
                        : 'No products found. Be the first to sell something!'
                }
            />
        );
    }
    return (
        <div className="pb-10">
            <ProductListClient
                key={categoryId ?? 'all'}
                initialItems={result.items}
                initialHasMore={result.success ? result.hasMore : false}
                categoryId={categoryId}
                demoItems={demoItems}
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

function ListEmpty({ message }: { message: string }) {
    return (
        <div className="px-4 py-10 text-center break-words">
            <p className="text-muted-foreground">{message}</p>
            <Button asChild className="mt-5 h-11 bg-blue-600 px-5 text-white hover:bg-blue-700">
                <Link href="/sell">Sell a product</Link>
            </Button>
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
    const categoryId = category?.trim() || undefined;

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
                <h1 className="text-2xl font-bold tracking-tight break-words sm:text-3xl">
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
                        defaultValue={searchTerm ?? ''}
                        placeholder="Search products..."
                        className="h-11 min-w-0 flex-1"
                    />
                    <select
                        name="category"
                        defaultValue={categoryId ?? ''}
                        aria-label="Filter by category"
                        className="h-11 min-w-0 rounded-md border border-input bg-background px-3 text-sm sm:w-48"
                    >
                        <option value="">All categories</option>
                        {categories.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </select>
                    <Button
                        type="submit"
                        className="h-11 shrink-0 bg-blue-600 px-4 text-white hover:bg-blue-700 sm:px-5"
                    >
                        Search
                    </Button>
                </form>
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
