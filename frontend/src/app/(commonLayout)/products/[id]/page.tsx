import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { productService } from '@/service/product.service';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import ProductDetails from '@/components/Layout/Products/ProductDetails';
import { getDemoProduct, isDemoProduct } from '@/data/demo-products';

async function ProductDetailsFetcher({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    // Demo/show product-er nijer details page — DB seed na howa porjonto ekhan thekei ashe
    if (isDemoProduct(id)) {
        const demo = getDemoProduct(id);
        if (!demo) notFound();
        return <ProductDetails productDetails={{ data: demo }} />;
    }
    const response = await productService.getSingleProducts({ id });

    if (response.error) {
        if (response.status === 404) {
            notFound();
        }
        return (
            <div className="container mx-auto px-4 py-16 text-center break-words">
                <h2 className="text-xl font-semibold">Could not load this product</h2>
                <p className="mt-2 text-sm text-muted-foreground">{response.error}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button asChild className="h-11 bg-blue-600 px-5 text-white hover:bg-blue-700">
                        <Link href={`/products/${id}`}>Try again</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 px-5">
                        <Link href="/products">Browse products</Link>
                    </Button>
                </div>
            </div>
        );
    }

    const data = response.data;
    const product = Array.isArray(data)
        ? data.find((p: any) => p.id === id) || null
        : data?.data ?? data;
    if (!product) {
        notFound();
    }
    return <ProductDetails productDetails={{ data: product }} />;
}

function ProductDetailsSkeleton() {
    return (
        <div className="container mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
                <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
                    <Skeleton className="aspect-square w-full rounded-2xl" />
                    <div className="flex gap-2">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <Skeleton key={index} className="aspect-square w-20 rounded-xl sm:w-24" />
                        ))}
                    </div>
                </div>
                <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-10 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-16 w-full rounded-xl" />
                    <hr className="border-border/60" />
                    <Skeleton className="h-10 w-48 max-w-full" />
                    <Skeleton className="h-4 w-64 max-w-full" />
                    <hr className="border-border/60" />
                    <Skeleton className="h-24 w-full rounded-lg" />
                    <Skeleton className="mt-4 h-12 w-full rounded-full" />
                    <div className="grid grid-cols-2 gap-3">
                        <Skeleton className="h-10 w-full rounded-full" />
                        <Skeleton className="h-10 w-full rounded-full" />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
    return (
        <main className="min-h-screen bg-background">
            <Suspense fallback={<ProductDetailsSkeleton />}>
                <ProductDetailsFetcher params={params} />
            </Suspense>
        </main>
    );
}

export const metadata: Metadata = {
    title: 'Product details',
    description: 'View this second-hand product on Opperd — condition, price and seller details.',
};
