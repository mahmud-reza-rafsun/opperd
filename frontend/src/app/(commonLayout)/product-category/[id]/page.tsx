import { Suspense } from 'react';
import type { Metadata } from 'next';
import Products from '@/components/Layout/Products/Products';
import { productService } from '@/service/product.service';
import { Skeleton } from '@/components/ui/skeleton';

async function ProductContent({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const response = await productService.getAllProducts();
    const allProducts = response.data?.data || response.data || [];
    // category onujayi filter — backend e category filter API ele seta use hobe
    const products = Array.isArray(allProducts)
        ? allProducts.filter((product: any) => product.categoryId === id || product.category?.id === id)
        : [];

    return <Products products={products} />;
}

function ProductsSkeleton() {
    return (
        <div className='container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8'>
            <div className='mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6'>
                {[...Array(3)].map((_, index) => (
                    <div key={index} className='flex flex-col space-y-3 p-4 border border-border/60 rounded-xl'>
                        <Skeleton className='aspect-[4/3] w-full rounded-xl' />
                        <div className='space-y-2 pt-2'>
                            <Skeleton className='h-4 w-full' />
                            <Skeleton className='h-4 w-3/4' />
                            <Skeleton className='h-6 w-1/2 mt-2' />
                        </div>
                        <Skeleton className='mt-4 h-11 w-full rounded-md' />
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
    return (
        <main className="min-h-screen bg-background">
            <h1 className="container mx-auto px-4 pt-6 text-xl font-bold break-words sm:px-6 sm:pt-8 sm:text-2xl lg:px-8">Category products</h1>
            <Suspense fallback={<ProductsSkeleton />}>
                <ProductContent params={params} />
            </Suspense>
        </main>
    );
}

export const metadata: Metadata = {
    title: "Category products",
    description: "Browse second-hand products in this category on Opperd.",
};
