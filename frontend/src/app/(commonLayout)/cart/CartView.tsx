'use client';

import T from '@/components/i18n/T';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { ProductThumb } from '@/components/orders/product-thumb';
import { formatPrice } from '@/lib/product-images';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrencyVersion } from '@/lib/currency';

export default function CartView() {
    useCurrencyVersion(); // location currency bodlale price update
    const { items, removeItem, changeQty, clearCart } = useCart();
    // Cart localStorage theke ashe — hydrate howar age empty-cart flash na
    // dekhiye skeleton shimmer dekhai.
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    // Instant remove/clear (optimistic), toast-e Undo diye rollback.
    const handleRemove = (id: string) => {
        const snapshot = useCart.getState().items;
        const removed = snapshot.find((item) => item.id === id);
        removeItem(id);
        toast.success('Removed from cart', {
            description: removed?.name,
            action: {
                label: 'Undo',
                onClick: () => useCart.setState({ items: snapshot }),
            },
        });
    };
    const handleClear = () => {
        const snapshot = useCart.getState().items;
        clearCart();
        toast.success('Cart cleared', {
            action: {
                label: 'Undo',
                onClick: () => useCart.setState({ items: snapshot }),
            },
        });
    };

    // currency onujayi subtotal — demo EUR product ৳ diye dekhabe na
    const subtotals = items.reduce<Record<string, number>>((acc, item) => {
        const code = (item.currency || 'EUR').toUpperCase();
        acc[code] = (acc[code] || 0) + item.price * item.qty;
        return acc;
    }, {});

    if (!mounted) {
        return (
            <div className="container mx-auto max-w-5xl px-4 py-6 sm:py-8" aria-busy="true">
                <Skeleton className="h-9 w-40" />
                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="flex flex-col gap-4 lg:col-span-2">
                        {[1, 2].map((item) => (
                            <div key={item} className="flex items-center gap-4 rounded-xl border border-border/40 p-4">
                                <Skeleton className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" />
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-4 w-3/4" />
                                    <Skeleton className="h-4 w-1/3" />
                                </div>
                                <Skeleton className="h-10 w-24" />
                            </div>
                        ))}
                    </div>
                    <div className="space-y-3 rounded-xl border border-border/40 p-4">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-11 w-full" />
                    </div>
                </div>
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="container mx-auto max-w-3xl px-4 py-12 text-center sm:py-16">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300"><ShoppingCart className="h-7 w-7" aria-hidden="true" /></span>
                <h1 className="mt-4 text-2xl font-semibold">Your cart is empty</h1>
                <p className="mt-2 text-muted-foreground">
                    You have not added any products yet.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                    <Button asChild className="h-11 bg-blue-600 px-5 font-medium text-white hover:bg-blue-700">
                        <Link href="/products">Browse products</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 px-5 font-medium">
                        <Link href="/sell">Sell a product</Link>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-5xl px-4 py-6 sm:py-8">
            <h1 className="text-2xl font-semibold sm:text-3xl"><T k="yourCart" /></h1>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* cart items list */}
                <div className="flex flex-col gap-4 lg:col-span-2">
                    {items.map((item) => (
                        <Card key={item.id}>
                            <CardContent className="flex flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-4">
                                <ProductThumb
                                    src={item.image}
                                    alt={item.name}
                                    className="h-16 w-16 sm:h-20 sm:w-20"
                                    sizes="(max-width: 640px) 64px, 80px"
                                />

                                <div className="min-w-32 flex-1">
                                    <Link href={`/products/${item.id}`} className="line-clamp-2 break-words font-medium hover:underline">
                                        {item.name}
                                    </Link>
                                    <p className="text-sm text-muted-foreground">
                                        {formatPrice(item.price, item.currency)} each
                                    </p>
                                </div>

                                {/* qty plus minus */}
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="size-10 sm:size-8"
                                        onClick={() => changeQty(item.id, item.qty - 1)}
                                        aria-label={item.qty <= 1 ? `Remove ${item.name}` : "Decrease quantity"}>
                                        <Minus className="h-4 w-4" />
                                    </Button>
                                    <span className="w-8 text-center font-medium">{item.qty}</span>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="size-10 sm:size-8"
                                        onClick={() => changeQty(item.id, item.qty + 1)}
                                        aria-label="Increase quantity">
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                </div>

                                <p className="ml-auto font-medium sm:ml-0 sm:w-24 sm:shrink-0 sm:text-right">
                                    {formatPrice(item.price * item.qty, item.currency)}
                                </p>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-10 shrink-0 sm:size-8"
                                    onClick={() => handleRemove(item.id)}
                                    aria-label={`Remove ${item.name}`}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </CardContent>
                        </Card>
                    ))}

                    <Button variant="outline" className="h-11 self-start px-4 sm:h-9" onClick={handleClear}>
                        Clear cart
                    </Button>
                </div>

                {/* order summary */}
                <Card className="h-fit lg:sticky lg:top-24">
                    <CardHeader>
                        <CardTitle><T k="orderSummary" /></CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                                Items ({items.reduce((sum, item) => sum + item.qty, 0)})
                            </span>
                        </div>
                        {Object.entries(subtotals).map(([code, total]) => (
                            <div key={code} className="flex items-center justify-between border-t border-border/40 pt-3 font-medium">
                                <span>Subtotal{Object.keys(subtotals).length > 1 ? ` (${code})` : ''}</span>
                                <span>{formatPrice(total, code)}</span>
                            </div>
                        ))}
                        <p className="text-xs text-muted-foreground">
                            Delivery charge will be calculated at checkout.
                        </p>
                        <Button asChild className="mt-2 h-11 w-full bg-blue-600 text-white hover:bg-blue-700 sm:h-10">
                            <Link href="/checkout"><T k="checkout" /></Link>
                        </Button>
                        <Button asChild variant="outline" className="h-11 w-full sm:h-10">
                            <Link href="/products">Continue shopping</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
