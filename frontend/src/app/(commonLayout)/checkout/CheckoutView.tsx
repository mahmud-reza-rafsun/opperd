'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '@/hooks/useCart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const paymentMethods = ['Cash on Delivery', 'Card', 'bKash'];

export default function CheckoutView() {
    const { items } = useCart();
    const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');

    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

    if (items.length === 0) {
        return (
            <div className="container mx-auto max-w-3xl px-4 py-12 text-center sm:py-16">
                <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" />
                <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
                <p className="mt-2 text-muted-foreground">
                    Add some products to your cart before checkout.
                </p>
                <Button asChild className="mt-6 h-11 px-5 sm:h-9">
                    <Link href="/products">Browse products</Link>
                </Button>
            </div>
        );
    }

    const handlePlaceOrder = (e: React.FormEvent) => {
        e.preventDefault();
        // order API ekhono connect kora hoy nai, tai fake success dekhano jabe na
        toast.info('Order API integration pending');
    };

    return (
        <div className="container mx-auto max-w-5xl px-4 py-6 sm:py-8">
            <h1 className="text-2xl font-bold sm:text-3xl">Checkout</h1>

            <form
                onSubmit={handlePlaceOrder}
                className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    {/* delivery details */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Delivery Details</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="name">Full name</Label>
                                <Input id="name" name="name" placeholder="Your name" required className="h-11 text-base sm:text-sm" />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="phone">Phone number</Label>
                                <Input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    placeholder="01XXXXXXXXX"
                                    required
                                    className="h-11 text-base sm:text-sm"
                                />
                            </div>
                            <div className="flex flex-col gap-2 sm:col-span-2">
                                <Label htmlFor="address">Address</Label>
                                <Textarea
                                    id="address"
                                    name="address"
                                    placeholder="House, road, area"
                                    required
                                    className="min-h-24 text-base sm:text-sm"
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="city">City</Label>
                                <Input id="city" name="city" placeholder="Your city" required className="h-11 text-base sm:text-sm" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* payment method, UI only */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Payment Method</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                            {paymentMethods.map((method) => (
                                <button
                                    key={method}
                                    type="button"
                                    onClick={() => setPaymentMethod(method)}
                                    className={`flex min-h-12 w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors ${
                                        paymentMethod === method
                                            ? 'border-primary bg-primary/5'
                                            : 'border-border hover:bg-muted/50'
                                    }`}>
                                    <span
                                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                            paymentMethod === method
                                                ? 'border-primary'
                                                : 'border-muted-foreground'
                                        }`}>
                                        {paymentMethod === method && (
                                            <span className="h-2 w-2 rounded-full bg-primary" />
                                        )}
                                    </span>
                                    {method}
                                </button>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                {/* order summary */}
                <Card className="h-fit lg:sticky lg:top-24">
                    <CardHeader>
                        <CardTitle>Order Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        {items.map((item) => (
                            <div
                                key={item.id}
                                className="flex items-start justify-between gap-3 text-sm">
                                <span className="min-w-0">
                                    <span className="block break-words">{item.name}</span>
                                    <span className="text-muted-foreground">Qty: {item.qty}</span>
                                </span>
                                <span className="shrink-0">
                                    ৳{(item.price * item.qty).toLocaleString('en-BD')}
                                </span>
                            </div>
                        ))}
                        <div className="flex items-center justify-between border-t pt-3 font-semibold">
                            <span>Subtotal</span>
                            <span>৳{subtotal.toLocaleString('en-BD')}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Delivery charge will be calculated when the order API is connected.
                        </p>
                        <Button type="submit" className="mt-2 h-11 w-full sm:h-10">
                            Place Order
                        </Button>
                        <Button asChild variant="outline" className="h-11 w-full sm:h-10">
                            <Link href="/cart">Back to cart</Link>
                        </Button>
                    </CardContent>
                </Card>
            </form>
        </div>
    );
}
