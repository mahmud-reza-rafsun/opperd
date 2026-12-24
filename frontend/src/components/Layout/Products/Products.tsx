'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Check, MapPin, ShoppingCart, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardDescription, CardTitle, CardFooter } from '@/components/ui/card';
import { conditionLabel, formatPrice, parseProductImages } from '@/lib/product-images';
import type { ProductItem } from '@/types/products.type';
import { demoProducts } from '@/data/demo-products';
import { useCart } from '@/hooks/useCart';

type ProductsProps = {
    products: ProductItem[] | any;
    // true hole real product-er pore demo/show card boshe (site bhora dekhanor jonno)
    withDemo?: boolean;
    // category/search onujayi filter kora demo list dile setai boshe, sob demo na
    demoItems?: ProductItem[];
};

export default function Products({ products, withDemo = false, demoItems }: ProductsProps) {
    const router = useRouter();
    const addItem = useCart((state) => state.addItem);
    const realList: ProductItem[] = Array.isArray(products)
        ? products
        : products?.data && Array.isArray(products.data)
          ? products.data
          : [];
    const merged = withDemo ? [...realList, ...(demoItems ?? demoProducts)] : realList;
    // eki product duibar ashle (real + demo / load more) ekbar-i show korbe
    const productList = merged.filter(
        (product, index) => merged.findIndex((item) => item.id === product.id) === index,
    );

    // Optimistic: click-er sathe sathe cart count/drawer update (local store),
    // button-e instant "Added" feedback. Kono karone add fail hole ager
    // cart state rollback kore toast-e janai.
    const [addedId, setAddedId] = useState<string | null>(null);
    const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (addedTimer.current) clearTimeout(addedTimer.current);
    }, []);

    const addToCart = (product: ProductItem): boolean => {
        const snapshot = useCart.getState().items;
        try {
            addItem({
                id: product.id,
                name: product.productTitle,
                price: Number(product.price) || 0,
                currency: product.currency || 'EUR',
                image: parseProductImages(product.images, product.thumbnail)[0],
            });
            setAddedId(product.id);
            if (addedTimer.current) clearTimeout(addedTimer.current);
            addedTimer.current = setTimeout(() => setAddedId(null), 1600);
            return true;
        } catch {
            useCart.setState({ items: snapshot });
            toast.error('Could not add to cart. Please try again.');
            return false;
        }
    };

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
                const href = `/products/${product.id}`;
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
                        <CardFooter className="flex-col items-stretch gap-2 pt-0">
                            <Button
                                type="button"
                                aria-label={`Buy now: ${product.productTitle}`}
                                onClick={() => {
                                    if (addToCart(product)) router.push('/checkout');
                                }}
                                className="h-11 w-full bg-blue-600 px-2 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                                <Zap className="h-4 w-4 shrink-0" />
                                Buy Now
                            </Button>
                            <div className="grid grid-cols-2 gap-2">
                                <Button
                                    asChild
                                    variant="outline"
                                    className="h-11 min-w-0 border-blue-600 px-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 sm:px-2 sm:text-sm dark:hover:bg-blue-950"
                                >
                                    <Link href={href} aria-label={`View details: ${product.productTitle}`} className="truncate">View Details</Link>
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    aria-label={`Add to cart: ${product.productTitle}`}
                                    onClick={() => {
                                        if (!addToCart(product)) return;
                                        toast.success('Added to cart', {
                                            description: product.productTitle,
                                            action: {
                                                label: 'View cart',
                                                onClick: () => router.push('/cart'),
                                            },
                                        });
                                    }}
                                    className="h-11 min-w-0 border-blue-600 px-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 sm:px-2 sm:text-sm dark:hover:bg-blue-950"
                                >
                                    {addedId === product.id ? (
                                        <>
                                            <Check className="h-4 w-4 shrink-0" />
                                            <span className="truncate">Added</span>
                                        </>
                                    ) : (
                                        <>
                                            <ShoppingCart className="h-4 w-4 shrink-0" />
                                            <span className="truncate">Add to Cart</span>
                                        </>
                                    )}
                                </Button>
                            </div>
                        </CardFooter>
                    </Card>
                );
            })}
        </div>
        </div>
    );
}
