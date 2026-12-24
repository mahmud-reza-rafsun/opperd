'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function CartView() {
    const { items, removeItem, changeQty, clearCart } = useCart();

    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

    if (items.length === 0) {
        return (
            <div className="container mx-auto max-w-3xl px-4 py-16 text-center">
                <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" />
                <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
                <p className="mt-2 text-muted-foreground">
                    You have not added any products yet.
                </p>
                <Button asChild className="mt-6">
                    <Link href="/products">Browse products</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-5xl px-4 py-8">
            <h1 className="text-2xl font-bold sm:text-3xl">Your Cart</h1>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* cart items list */}
                <div className="flex flex-col gap-4 lg:col-span-2">
                    {items.map((item) => (
                        <Card key={item.id}>
                            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
                                {item.image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        className="h-20 w-20 shrink-0 rounded-lg object-cover"
                                    />
                                ) : (
                                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-muted">
                                        <ShoppingCart className="h-6 w-6 text-muted-foreground" />
                                    </div>
                                )}

                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium">{item.name}</p>
                                    <p className="text-sm text-muted-foreground">
                                        ৳{item.price.toLocaleString('en-BD')} each
                                    </p>
                                </div>

                                {/* qty plus minus */}
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        onClick={() => changeQty(item.id, item.qty - 1)}
                                        aria-label="Decrease quantity">
                                        <Minus className="h-4 w-4" />
                                    </Button>
                                    <span className="w-8 text-center font-medium">{item.qty}</span>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        onClick={() => changeQty(item.id, item.qty + 1)}
                                        aria-label="Increase quantity">
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                </div>

                                <p className="font-semibold sm:w-24 sm:text-right">
                                    ৳{(item.price * item.qty).toLocaleString('en-BD')}
                                </p>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeItem(item.id)}
                                    aria-label={`Remove ${item.name}`}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </CardContent>
                        </Card>
                    ))}

                    <Button variant="outline" className="self-start" onClick={clearCart}>
                        Clear cart
                    </Button>
                </div>

                {/* order summary */}
                <Card className="h-fit">
                    <CardHeader>
                        <CardTitle>Order Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                                Items ({items.reduce((sum, item) => sum + item.qty, 0)})
                            </span>
                            <span>৳{subtotal.toLocaleString('en-BD')}</span>
                        </div>
                        <div className="flex items-center justify-between border-t pt-3 font-semibold">
                            <span>Subtotal</span>
                            <span>৳{subtotal.toLocaleString('en-BD')}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Delivery charge will be calculated at checkout.
                        </p>
                        <Button asChild className="mt-2 w-full">
                            <Link href="/checkout">Proceed to Checkout</Link>
                        </Button>
                        <Button asChild variant="outline" className="w-full">
                            <Link href="/products">Continue shopping</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
