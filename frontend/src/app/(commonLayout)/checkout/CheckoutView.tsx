'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CreditCard, Loader2, ShieldCheck, ShoppingCart, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { placeOrder } from '@/components/actions/order.action';
import { ProductThumb } from '@/components/orders/product-thumb';
import { useCart } from '@/hooks/useCart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatMoney, type PaymentMethodChoice } from '@/types/order.type';
import { cn } from '@/lib/utils';

const PAYMENT_OPTIONS: {
    value: PaymentMethodChoice;
    title: string;
    description: string;
    note?: string;
    badges: string[];
    icon: React.ReactNode;
}[] = [
    {
        value: 'SSLCOMMERZ',
        title: 'bKash / Nagad / Card — Bangladesh',
        description: 'Pay with bKash, Nagad, Rocket or a Bangladeshi bank card via SSLCommerz.',
        badges: ['bKash', 'Nagad', 'Rocket', 'BD cards'],
        icon: <Smartphone className="h-6 w-6" />,
    },
    {
        value: 'STRIPE',
        title: 'International card — Stripe',
        description: 'Pay with Visa, Mastercard or Amex from anywhere in the world via Stripe.',
        note: 'Only for international (USD / non-BDT) priced products. Stripe cannot charge BDT orders — for BDT products please pay with bKash / Nagad via SSLCommerz above.',
        badges: ['Visa', 'Mastercard', 'Amex'],
        icon: <CreditCard className="h-6 w-6" />,
    },
];

export default function CheckoutView() {
    const { items, clearCart } = useCart();
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethodChoice>('SSLCOMMERZ');
    const [isPlacing, setIsPlacing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);

    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

    // order create hoye payment start na hole cart clear hoye jay,
    // tokhon empty-cart er bodle order er error panel dekhano hoy
    if (items.length === 0 && placedOrderId) {
        return (
            <div className="container mx-auto max-w-3xl px-4 py-12 text-center sm:py-16">
                <AlertCircle className="mx-auto h-12 w-12 text-destructive" />
                <h1 className="mt-4 text-2xl font-bold">Payment could not be started</h1>
                <p className="mx-auto mt-2 max-w-md text-muted-foreground">
                    {error || 'Your order was placed, but the payment gateway could not be opened.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                    <Button asChild className="h-11 px-5 sm:h-9">
                        <Link href={`/orders/${placedOrderId}`}>Open order &amp; retry payment</Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 px-5 sm:h-9">
                        <Link href="/orders">My orders</Link>
                    </Button>
                </div>
            </div>
        );
    }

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

    const handlePlaceOrder = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (isPlacing) return;

        const form = new FormData(e.currentTarget);
        setIsPlacing(true);
        setError(null);

        try {
            const result = await placeOrder({
                items: items.map((item) => ({ productId: item.id, quantity: item.qty })),
                shippingName: String(form.get('name') ?? '').trim(),
                shippingPhone: String(form.get('phone') ?? '').trim(),
                shippingAddress: String(form.get('address') ?? '').trim(),
                shippingCity: String(form.get('city') ?? '').trim(),
                shippingPostalCode: String(form.get('postalCode') ?? '').trim() || undefined,
                paymentMethod,
            });

            if (result.orderId) {
                // order create hoye geche — duplicate order atkate cart clear
                setPlacedOrderId(result.orderId);
                clearCart();
            }

            if (result.success && result.redirectUrl) {
                toast.success('Order placed — redirecting to payment…');
                window.location.href = result.redirectUrl;
                return;
            }

            const message = result.error || 'Could not place the order. Please try again.';
            setError(message);
            toast.error(message);
        } catch {
            const message = 'Something went wrong while placing the order. Please try again.';
            setError(message);
            toast.error(message);
        } finally {
            setIsPlacing(false);
        }
    };

    return (
        <div className="container mx-auto max-w-5xl px-4 py-6 sm:py-8">
            <h1 className="text-2xl font-bold sm:text-3xl">Checkout</h1>

            {error ? (
                <div
                    role="alert"
                    className="mt-4 flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                    <div className="min-w-0">
                        <p className="font-medium">Order not completed</p>
                        <p className="mt-0.5 break-words text-muted-foreground">{error}</p>
                        {placedOrderId ? (
                            <Link
                                href={`/orders/${placedOrderId}`}
                                className="mt-1 inline-block font-medium text-primary hover:underline">
                                Open your order to retry payment
                            </Link>
                        ) : null}
                    </div>
                </div>
            ) : null}

            <form onSubmit={handlePlaceOrder} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    {/* delivery details */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Delivery Details</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="name">Full name</Label>
                                <Input id="name" name="name" placeholder="Your name" required autoComplete="name" className="h-11 text-base sm:text-sm" />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="phone">Phone number</Label>
                                <Input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    placeholder="01XXXXXXXXX"
                                    required
                                    autoComplete="tel"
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
                                    autoComplete="street-address"
                                    className="min-h-24 text-base sm:text-sm"
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="city">City</Label>
                                <Input id="city" name="city" placeholder="Your city" required autoComplete="address-level2" className="h-11 text-base sm:text-sm" />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="postalCode">Postal code (optional)</Label>
                                <Input id="postalCode" name="postalCode" placeholder="1200" autoComplete="postal-code" className="h-11 text-base sm:text-sm" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* payment choice: SSLCommerz (BD) vs Stripe (international) */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Payment Method</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                            {PAYMENT_OPTIONS.map((option) => {
                                const selected = paymentMethod === option.value;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() => setPaymentMethod(option.value)}
                                        className={cn(
                                            'flex min-h-12 w-full items-start gap-3 rounded-lg border px-4 py-3 text-left transition-colors',
                                            selected
                                                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                                : 'border-border hover:bg-muted/50',
                                        )}>
                                        <span
                                            className={cn(
                                                'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                                                selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                                            )}>
                                            {option.icon}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-sm font-semibold">{option.title}</span>
                                            <span className="mt-0.5 block text-sm text-muted-foreground">{option.description}</span>
                                            {option.note ? (
                                                <span className="mt-1 block text-xs font-medium text-amber-600 dark:text-amber-500">{option.note}</span>
                                            ) : null}
                                            <span className="mt-2 flex flex-wrap gap-1.5">
                                                {option.badges.map((badge) => (
                                                    <span
                                                        key={badge}
                                                        className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                                        {badge}
                                                    </span>
                                                ))}
                                            </span>
                                        </span>
                                        <span
                                            className={cn(
                                                'mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                                                selected ? 'border-primary' : 'border-muted-foreground',
                                            )}>
                                            {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
                                        </span>
                                    </button>
                                );
                            })}
                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                                You will be redirected to the secure payment gateway to complete your payment.
                            </p>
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
                            <div key={item.id} className="flex items-start gap-3 text-sm">
                                <ProductThumb
                                    src={item.image}
                                    alt={item.name}
                                    className="h-11 w-11 sm:h-12 sm:w-12"
                                    sizes="48px"
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="block break-words">{item.name}</span>
                                    <span className="text-muted-foreground">
                                        {formatMoney(item.price)} × {item.qty}
                                    </span>
                                </span>
                                <span className="shrink-0 font-medium">{formatMoney(item.price * item.qty)}</span>
                            </div>
                        ))}
                        <div className="flex items-center justify-between border-t pt-3 font-semibold">
                            <span>Subtotal</span>
                            <span>{formatMoney(subtotal)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Delivery charge, if any, is added by the server when the order is placed.
                        </p>
                        <Button type="submit" disabled={isPlacing} className="mt-2 h-11 w-full sm:h-10">
                            {isPlacing ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Placing order…
                                </>
                            ) : paymentMethod === 'SSLCOMMERZ' ? (
                                'Place order & pay with bKash / Nagad'
                            ) : (
                                'Place order & pay with Stripe'
                            )}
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
