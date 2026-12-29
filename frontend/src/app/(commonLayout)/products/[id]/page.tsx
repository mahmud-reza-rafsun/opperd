import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { productService } from '@/service/product.service';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import ProductDetails from '@/components/Layout/Products/ProductDetails';
import { getDemoProduct, isDemoProduct } from '@/data/demo-products';
import { SITE_NAME, SITE_URL, truncateForMeta } from '@/lib/seo';

// Product-er tothyo ek jayga theke — metadata ar page duijaygay-i lage.
async function getRealProduct(id: string) {
    const response = await productService.getSingleProducts({ id });
    if (response.error) return { product: null, response };
    const data = response.data;
    const product = Array.isArray(data)
        ? data.find((p: any) => p.id === id) || null
        : data?.data ?? data;
    return { product, response };
}

function productImage(product: any): string | undefined {
    const raw = product?.thumbnail || product?.images;
    if (Array.isArray(raw)) return raw.find((item: any) => typeof item === 'string');
    if (typeof raw === 'string') return raw.split(',')[0]?.trim() || undefined;
    return undefined;
}

async function ProductDetailsFetcher({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    // Demo/show product-er nijer details page — DB seed na howa porjonto ekhan thekei ashe
    if (isDemoProduct(id)) {
        const demo = getDemoProduct(id);
        if (!demo) notFound();
        return <ProductDetails productDetails={{ data: demo }} />;
    }
    const { product, response } = await getRealProduct(id);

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

    if (!product) {
        notFound();
    }

    // Product structured data — Google search-e price/condition dekhate pare.
    const image = productImage(product);
    const productJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.productTitle || product.title || 'Product',
        description: product.description || undefined,
        image: image ? [image] : undefined,
        sku: product.id,
        category: product.category?.name || undefined,
        offers: {
            '@type': 'Offer',
            url: `${SITE_URL}/products/${product.id}`,
            priceCurrency: product.currency || 'BDT',
            price: product.price != null ? String(product.price) : undefined,
            itemCondition:
                product.productCondition === 'NEW'
                    ? 'https://schema.org/NewCondition'
                    : 'https://schema.org/UsedCondition',
            availability:
                product.status === 'ACTIVE'
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
        },
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
            />
            <ProductDetails productDetails={{ data: product }} />
        </>
    );
}

function ProductDetailsSkeleton() {
    return (
        <div className="container mx-auto max-w-[100rem] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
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
                    <hr className="border-border/40" />
                    <Skeleton className="h-10 w-48 max-w-full" />
                    <Skeleton className="h-4 w-64 max-w-full" />
                    <hr className="border-border/40" />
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

// Prottek product page-er nijer title/description/OG image — Google-e
// product-er name diyei search-e ashbe. Demo product index hobe na.
export async function generateMetadata({
    params,
}: {
    params: Promise<{ id: string }>;
}): Promise<Metadata> {
    const { id } = await params;

    if (isDemoProduct(id)) {
        const demo = getDemoProduct(id);
        return {
            title: demo?.productTitle || 'Product details',
            description: 'View this product on Opperd — condition, price and seller details.',
            robots: { index: false, follow: false },
        };
    }

    const { product } = await getRealProduct(id);
    if (!product) {
        return {
            title: 'Product details',
            description: 'View this product on Opperd — condition, price and seller details.',
            robots: { index: false, follow: false },
        };
    }

    const title = product.productTitle || product.title || 'Product details';
    const description = truncateForMeta(
        product.description ||
            `Buy ${title} on Opperd, the Bangladeshi buy and sell marketplace.`,
    );
    const image = productImage(product);
    const url = `/products/${id}`;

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
            images: image ? [{ url: image, alt: title }] : undefined,
        },
        twitter: {
            card: 'summary_large_image',
            title: `${title} | ${SITE_NAME}`,
            description,
            images: image ? [image] : undefined,
        },
    };
}
