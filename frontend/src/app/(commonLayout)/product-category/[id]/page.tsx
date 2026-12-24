import { Suspense } from 'react';
import type { Metadata } from 'next';
import Products from '@/components/Layout/Products/Products';
import { productService } from '@/service/product.service';
import { Skeleton } from '@/components/ui/skeleton';
import { demoCategories, getDemoProductsByCategory } from '@/data/demo-products';
import { categoryService } from '@/service/category.service';

async function ProductContent({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    // Ek-i product API theke category filter — homepage/all products/category sob jaygay same data
    const response = await productService.getAllProducts({ categoryId: id, limit: 100 });
    const allProducts = response.data?.data || response.data || [];
    const realProducts = Array.isArray(allProducts)
        ? allProducts.filter((product: any) => product.categoryId === id || product.category?.id === id)
        : [];
    // Real (DB) category hole name diye demo match kore — jemon real
    // "Electronics" page-eo demo electronics show korbe.
    let category = demoCategories.find((item) => item.id === id);
    if (!category) {
        const categoryResponse = await categoryService.getAllCategories();
        const raw = categoryResponse?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        category = list.find((item: any) => item.id === id);
    }
    // DB seed na howa porjonto demo product category onujayi show kore
    const products = [...realProducts, ...getDemoProductsByCategory(id, category?.name)];

    return (
        <>
            {category && (
                <p className="container mx-auto px-4 pt-2 text-sm text-muted-foreground sm:px-6 lg:px-8">
                    {category.name} — {products.length} product{products.length === 1 ? '' : 's'}
                </p>
            )}
            <Products products={products} />
        </>
    );
}

function ProductsSkeleton() {
    return (
        <div className='container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8'>
            <div className='mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6'>
                {[...Array(3)].map((_, index) => (
                    <div key={index} className='flex flex-col space-y-3 p-4 border border-border/60 rounded-xl'>
                        <Skeleton className='aspect-[4/3] w-full rounded-xl' />
                        <div className='space-y-2 pt-2'>
                            <Skeleton className='h-4 w-full' />
                            <Skeleton className='h-4 w-3/4' />
                            <Skeleton className='h-6 w-1/2 mt-2' />
                        </div>
                        <Skeleton className='mt-4 h-11 w-full rounded-md' />
                        <div className='mt-2 grid grid-cols-2 gap-2'>
                            <Skeleton className='h-11 w-full rounded-md' />
                            <Skeleton className='h-11 w-full rounded-md' />
                        </div>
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
