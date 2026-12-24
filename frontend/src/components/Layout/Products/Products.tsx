'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardDescription, CardTitle, CardFooter } from '@/components/ui/card';

type Product = {
    id: string;
    productTitle: string;
    images: string;
    description?: string;
    price?: number;
    originalPrice?: number;
    shippingInfo?: string;
};

type ProductsProps = {
    products: Product[] | any;
};

export default function Products({ products }: ProductsProps) {
    // সেফটি চেক যাতে অ্যারে না হলেও অ্যাপ ক্র্যাশ না করে
    const productList = Array.isArray(products)
        ? products
        : (products?.data && Array.isArray(products.data))
            ? products.data
            : [];

    return (
        <div className='container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8'>

            {productList.length === 0 ? (
                <div className="px-4 py-10 text-center">
                    <p className="text-gray-500 dark:text-gray-400">No products found.</p>
                </div>
            ) : (
                <div className='mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6'>
                    {productList.map((product: Product) => (
                        <Card key={product.id} className='flex w-full min-w-0 flex-col justify-between overflow-hidden border border-border/60 pt-0 shadow-sm transition-shadow hover:shadow-md [--card-spacing:--spacing(3)] sm:[--card-spacing:--spacing(4)]'>
                            <div>
                                <CardContent className='px-0 pt-0'>
                                    <div className='relative aspect-[4/3] w-full overflow-hidden bg-muted'>
                                        <Image
                                            src={product.images || '/logo.png'}
                                            alt={product.productTitle || 'Product Image'}
                                            fill
                                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                                            className='object-cover rounded-t-xl transition-transform duration-300 hover:scale-105'
                                        />
                                    </div>
                                </CardContent>
                                <CardHeader className='pb-3'>
                                    <CardTitle className='line-clamp-2 text-sm font-semibold break-words sm:text-base'>
                                        {product.productTitle}
                                    </CardTitle>
                                    <CardDescription className='mt-1 line-clamp-2 text-xs break-words'>
                                        {product.description || 'Second-hand product in good condition.'}
                                    </CardDescription>

                                    {/* Price and shipping section like the reference image */}
                                    <div className='mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5'>
                                        <span className='text-lg font-bold break-all text-foreground sm:text-xl'>
                                            {product.price ? `$${product.price}` : 'Price on request'}
                                        </span>
                                        {product.originalPrice && (
                                            <span className='text-sm text-muted-foreground line-through'>
                                                ${product.originalPrice}
                                            </span>
                                        )}
                                    </div>
                                    <p className='mt-1 truncate text-xs font-medium text-emerald-600 dark:text-emerald-400'>
                                        {product.shippingInfo || 'Shipping calculated at checkout'}
                                    </p>
                                </CardHeader>
                            </div>

                            <CardFooter className='pt-0 gap-2'>
                                <Button asChild className='h-11 w-full px-2 text-sm'>
                                    <Link href={`/products/${product.id}`}>
                                        View Details
                                    </Link>
                                </Button>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
