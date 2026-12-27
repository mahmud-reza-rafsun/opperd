import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import Products from '@/components/Layout/Products/Products';
import { productService } from '@/service/product.service';
import { Skeleton } from '@/components/ui/skeleton';
import { demoCategories, getDemoProductsByCategory } from '@/data/demo-products';
import { categoryService } from '@/service/category.service';
import { SITE_NAME } from '@/lib/seo';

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

    // Bhul/unknown category id hole khali list na dekhiye porishkar state
    if (!category && products.length === 0) {
        return (
            <div className="container mx-auto px-4 py-16 text-center break-words">
                <h1 className="text-xl font-semibold">Category not found</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    {response.error
                        ? 'We could not load this category. Please try again later.'
                        : 'This category does not exist or has been removed.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                    <Button asChild className="h-11 bg-blue-600 px-5 font-medium text-white hover:bg-blue-700">
                        <Link href="/products">Browse all products</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 px-5 font-medium">
                        <Link href="/">Back to home</Link>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="container mx-auto px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
                <h1 className="text-xl font-semibold break-words sm:text-2xl">
                    {category?.name ?? 'Category products'}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {products.length} product{products.length === 1 ? '' : 's'} in this category
                </p>
            </div>
            <Products products={products} />
        </>
    );
}

function ProductsSkeleton() {
    return (
        <div className='container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8'>
            <Skeleton className='h-7 w-48 max-w-full' />
            <Skeleton className='mt-2 h-4 w-36 max-w-full' />
            <div className='mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6'>
                {[...Array(3)].map((_, index) => (
                    <div key={index} className='flex flex-col space-y-3 p-4 border border-border/40 rounded-xl'>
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
            <Suspense fallback={<ProductsSkeleton />}>
                <ProductContent params={params} />
            </Suspense>
        </main>
    );
}

// Category onujayi title/description — "Electronics products" jatiyo
// search-e category page-ta ashbe. Demo category index hobe na.
export async function generateMetadata({
    params,
}: {
    params: Promise<{ id: string }>;
}): Promise<Metadata> {
    const { id } = await params;

    const demo = demoCategories.find((item) => item.id === id);
    if (demo) {
        return {
            title: `${demo.name} products`,
            description: `Browse ${demo.name} products on Opperd.`,
            robots: { index: false, follow: false },
        };
    }

    let category: any = null;
    try {
        const categoryResponse = await categoryService.getAllCategories();
        const raw = categoryResponse?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
        category = list.find((item: any) => item.id === id) || null;
    } catch {
        category = null;
    }

    if (!category) {
        return {
            title: 'Category products',
            description: 'Browse new and second-hand products in this category on Opperd.',
            robots: { index: false, follow: false },
        };
    }

    const title = `${category.name} products`;
    const description = `Buy and sell ${category.name} products on Opperd, the Bangladeshi marketplace for new and second-hand items.`;
    const url = `/product-category/${id}`;

    return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: {
            type: 'website',
            siteName: SITE_NAME,
            title: `${title} | ${SITE_NAME}`,
            description,
            url,
            images: category.image ? [{ url: category.image, alt: title }] : undefined,
        },
        twitter: {
            card: 'summary_large_image',
            title: `${title} | ${SITE_NAME}`,
            description,
            images: category.image ? [category.image] : undefined,
        },
    };
}
