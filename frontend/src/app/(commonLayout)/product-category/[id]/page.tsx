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
        <div className='container mx-auto py-8'>
            <div className='grid grid-cols-1 gap-6 px-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:px-0 mt-4'>
                {[...Array(3)].map((_, index) => (
                    <div key={index} className='flex flex-col space-y-3 p-4 border border-border/60 rounded-xl'>
                        <Skeleton className='aspect-video h-64 w-full rounded-xl' />
                        <div className='space-y-2 pt-2'>
                            <Skeleton className='h-4 w-full' />
                            <Skeleton className='h-4 w-3/4' />
                            <Skeleton className='h-6 w-1/2 mt-2' />
                        </div>
                        <Skeleton className='h-10 w-full rounded-md mt-4' />
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
    return (
        <main>
            <h1 className="container mx-auto px-5 pt-8 text-xl font-bold lg:px-0 lg:text-2xl">Category products</h1>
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
