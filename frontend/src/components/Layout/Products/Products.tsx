'use client';

import Image from 'next/image';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardDescription, CardTitle, CardFooter } from '@/components/ui/card';
import { conditionLabel, formatPrice, parseProductImages } from '@/lib/product-images';
import type { ProductItem } from '@/types/products.type';
import { demoProducts, isDemoProduct } from '@/data/demo-products';

type ProductsProps = {
    products: ProductItem[] | any;
    // true hole real product-er pore demo/show card boshe (site bhora dekhanor jonno)
    withDemo?: boolean;
};

export default function Products({ products, withDemo = false }: ProductsProps) {
    const realList: ProductItem[] = Array.isArray(products)
        ? products
        : products?.data && Array.isArray(products.data)
          ? products.data
          : [];
    const productList = withDemo ? [...realList, ...demoProducts] : realList;

    if (productList.length === 0) {
        return (
            <div className="px-4 py-10 text-center">
                <p className="text-gray-500 dark:text-gray-400">No products found.</p>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8"><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
            {productList.map((product) => {
                const href = isDemoProduct(product.id) ? '/products' : `/products/${product.id}`;
                const image =
                    parseProductImages(product.images, product.thumbnail)[0] || '/logo.png';
                return (
                    <Card
                        key={product.id}
                        className="flex w-full min-w-0 flex-col justify-between overflow-hidden border border-border/60 pt-0 shadow-sm transition-shadow hover:shadow-md [--card-spacing:--spacing(3)] sm:[--card-spacing:--spacing(4)]"
                    >
                        <div>
                            <CardContent className="px-0 pt-0">
                                <Link
                                    href={href}
                                    className="relative block aspect-[4/3] w-full overflow-hidden bg-muted"
                                >
                                    <Image
                                        src={image}
                                        alt={product.productTitle || 'Product Image'}
                                        fill
                                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                                        className="rounded-t-xl object-cover transition-transform duration-300 hover:scale-105"
                                    />
                                    {product.productCondition && (
                                        <Badge
                                            variant="secondary"
                                            className="absolute top-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-full px-2 py-0.5 text-[11px] font-semibold"
                                        >
                                            {conditionLabel(product.productCondition)}
                                        </Badge>
                                    )}
                                </Link>
                            </CardContent>
                            <CardHeader className="pb-3">
                                <CardTitle className="line-clamp-2 text-sm font-semibold break-words sm:text-base">
                                    <Link href={href} className="hover:underline">
                                        {product.productTitle}
                                    </Link>
                                </CardTitle>
                                <CardDescription className="mt-1 line-clamp-2 text-xs break-words">
                                    {product.description || 'Second-hand product in good condition.'}
                                </CardDescription>
                                <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                    <span className="text-lg font-bold break-all text-foreground sm:text-xl">
                                        {formatPrice(product.price, product.currency)}
                                    </span>
                                </div>
                                <p className="mt-1 flex items-center gap-1 truncate text-xs font-medium text-muted-foreground">
                                    {product.location ? (
                                        <>
                                            <MapPin className="h-3 w-3 shrink-0" />
                                            <span className="truncate">{product.location}</span>
                                        </>
                                    ) : (
                                        'Shipping calculated at checkout'
                                    )}
                                </p>
                            </CardHeader>
                        </div>
                        <CardFooter className="gap-2 pt-0">
                            <Button asChild className="h-11 w-full bg-blue-600 px-2 text-sm text-white hover:bg-blue-700">
                                <Link href={href}>View Details</Link>
                            </Button>
                        </CardFooter>
                    </Card>
                );
            })}
        </div>
        </div>
    );
}
