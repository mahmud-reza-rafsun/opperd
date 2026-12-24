import { Suspense } from 'react';
import type { Metadata } from 'next';
import { productService } from '@/service/product.service';
import Products from '@/components/Layout/Products/Products';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
    title: 'Products | Opperd',
    description:
        'Browse products for sale on Opperd — second-hand and new items across categories, with prices and shipping info.',
};

// search থাকলে search API, না থাকলে সব product
async function ProductListFetcher({ search }: { search?: string }) {
    const response = search
        ? await productService.searchProducts({ searchTerm: search })
        : await productService.getAllProducts();

    if (response?.error) {
        return (
            <div className="text-center py-10">
                <p className="text-destructive">Failed to load products. Please try again later.</p>
                <p className="text-sm text-muted-foreground mt-2">{response.error}</p>
            </div>
        );
    }

    const data = response?.data;
    const productList = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
            ? data.data
            : [];

    if (productList.length === 0) {
        return (
            <div className="text-center py-10">
                <p className="text-muted-foreground">
                    {search
                        ? `No products found for "${search}".`
                        : 'No products found.'}
                </p>
            </div>
        );
    }

    return <Products products={data} />;
}

function ProductListSkeleton() {
    return (
        <div className="container mx-auto py-8">
            <div className="grid grid-cols-1 gap-6 px-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:px-0 mt-4">
                {Array.from({ length: 8 }).map((_, index) => (
                    <div key={index} className="flex flex-col gap-3">
                        <Skeleton className="h-64 w-full rounded-xl" />
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                ))}
            </div>
        </div>
    );
}

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<{ search?: string }>;
}) {
    const { search } = await searchParams;
    const searchTerm = search?.trim() || undefined;

    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto px-5 lg:px-0 pt-8">
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    {searchTerm ? `Results for "${searchTerm}"` : 'All Products'}
                </h1>
                <p className="text-muted-foreground mt-2">
                    Browse second-hand and new products listed on Opperd.
                </p>

                {/* simple GET search form, ?search= diye page reload hobe */}
                <form action="/products" method="get" className="mt-6 flex max-w-xl gap-2">
                    <Input
                        type="search"
                        name="search"
                        defaultValue={searchTerm ?? ''}
                        placeholder="Search products..."
                        className="h-10"
                    />
                    <Button type="submit" className="h-10 shrink-0">
                        Search
                    </Button>
                </form>
            </div>

            <Suspense key={searchTerm ?? 'all'} fallback={<ProductListSkeleton />}>
                <ProductListFetcher search={searchTerm} />
            </Suspense>
        </main>
    );
}
