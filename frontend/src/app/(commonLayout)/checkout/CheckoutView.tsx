'use client';

import T from '@/components/i18n/T';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ShieldCheck, ShoppingCart } from 'lucide-react';
import { BkashIcon, CardBrandIcons, StripeIcon } from '@/components/payment/payment-icons';
import { toast } from 'sonner';
import { placeOrder } from '@/components/actions/order.action';
import CouponApply from '@/components/coupon/CouponApply';
import type { AppliedCoupon } from '@/service/coupon.service';
import { ProductThumb } from '@/components/orders/product-thumb';
import { useCart } from '@/hooks/useCart';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import type { PaymentMethodChoice } from '@/types/order.type';
import { formatPrice } from '@/lib/product-images';
import { isDemoProduct } from '@/data/demo-products';
import { cn } from '@/lib/utils';
import { chargeCurrencyForBuyer, convertAmount, formatCurrencyAmount, useCurrencyVersion, useDisplayCurrency } from '@/lib/currency';
import { useSelectedLocation } from '@/hooks/useSelectedLocation';

const PAYMENT_OPTIONS: {
    value: PaymentMethodChoice;
    title: string;
    note: string;
    cardIcons?: boolean;
    icon: React.ReactNode;
}[] = [
    {
        value: 'BKASH',
        title: 'bKash',
        note: 'Pay in BDT (Bangladesh)',
        icon: <BkashIcon className="h-10" />,
    },
    {
        value: 'STRIPE',
        title: 'Stripe',
        note: 'Pay by card in your currency',
        cardIcons: true,
        icon: <StripeIcon className="h-9" />,
    },
];

export default function CheckoutView() {
    useCurrencyVersion(); // location currency bodlale price update
    const displayCurrency = useDisplayCurrency((state) => state.code);
    const selectedLocation = useSelectedLocation((state) => state.selected);
    const { items, clearCart } = useCart();
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethodChoice>('BKASH');
    const [isPlacing, setIsPlacing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);
    const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
    // Cart hydrate howar age empty-cart flash na, skeleton shimmer
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    // currency onujayi subtotal — demo EUR product ৳ diye dekhabe na
    const subtotals = items.reduce<Record<string, number>>((acc, item) => {
        const code = (item.currency || 'EUR').toUpperCase();
        acc[code] = (acc[code] || 0) + item.price * item.qty;
        return acc;
    }, {});
    const hasDemoItem = items.some((item) => isDemoProduct(item.id));
    // Coupon ekta currency-r subtotal-e hishab hoy — mixed currency cart-e
    // coupon bosbe na, demo item thakleo na (order-i hobe na).
    const couponCurrencies = Object.keys(subtotals);
    const couponCurrency = couponCurrencies.length === 1 ? couponCurrencies[0] : null;
    const couponSubtotal = couponCurrency ? subtotals[couponCurrency] : 0;
    const showCoupon = !hasDemoItem && couponCurrency !== null && couponSubtotal > 0;
    // Buyer-country converted charge: BD buyer EUR product kinleo
    // bKash-e converted BDT, non-BD buyer BDT product kinle Stripe-e
    // converted buyer currency. Gateway product currency diye na,
    // buyer currency diye thik hoy.
    const hasMixedCurrency = couponCurrencies.length > 1;
    const hasQtyOverOne = items.some((item) => item.qty > 1);
    const cartCurrency = couponCurrency;
    const buyerCurrency = displayCurrency ?? cartCurrency;
    const chargeCurrency = buyerCurrency ? chargeCurrencyForBuyer(buyerCurrency) : null;
    const chargeTotal =
        cartCurrency && chargeCurrency
            ? convertAmount(
                  appliedCoupon?.totalAfterDiscount ?? couponSubtotal,
                  cartCurrency,
                  chargeCurrency,
              )
            : null;
    const chargeLabel =
        chargeTotal !== null && chargeCurrency
            ? formatCurrencyAmount(
                  chargeCurrency === 'BDT' ? Math.round(chargeTotal) : chargeTotal,
                  chargeCurrency,
              )
            : null;
    const isPaymentOptionDisabled = (value: PaymentMethodChoice) =>
        buyerCurrency !== null &&
        ((value === 'BKASH' && buyerCurrency !== 'BDT') ||
            (value === 'STRIPE' && buyerCurrency === 'BDT'));
    const paymentTouched = useRef(false);

    // BD buyer hole bKash, na hole Stripe age theke select thakbe.
    useEffect(() => {
        if (items.length === 0 || hasMixedCurrency || !buyerCurrency) return;
        const validMethod: PaymentMethodChoice =
            buyerCurrency === 'BDT' ? 'BKASH' : 'STRIPE';
        // Currency-r sathe na mille user-er ager choice-o bodle dei,
        // na hole order hoye payment gateway-te giye fail korbe.
        if (!paymentTouched.current || paymentMethod !== validMethod) {
            setPaymentMethod(validMethod);
        }
    }, [items, hasMixedCurrency, paymentMethod, buyerCurrency]);

    // Demo/mixed-currency hoye gele applied coupon ar valid na — clear.
    useEffect(() => {
        if (!showCoupon) setAppliedCoupon(null);
    }, [showCoupon]);

    // order create hoye payment start na hole cart clear hoye jay,
    // tokhon empty-cart er bodle order er error panel dekhano hoy
    if (!mounted) {
        return (
            <div className="container mx-auto max-w-5xl px-4 py-6 sm:py-8" aria-busy="true">
                <Skeleton className="h-9 w-40" />
                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="flex flex-col gap-6 lg:col-span-2">
                        <div className="space-y-4 rounded-xl border border-border/60 p-4">
                            <Skeleton className="h-5 w-40" />
                            <Skeleton className="h-11 w-full" />
                            <Skeleton className="h-11 w-full" />
                            <Skeleton className="h-24 w-full" />
                        </div>
                        <div className="space-y-3 rounded-xl border border-border/60 p-4">
                            <Skeleton className="h-5 w-40" />
                            <Skeleton className="h-16 w-full" />
                            <Skeleton className="h-16 w-full" />
                        </div>
                    </div>
                    <div className="space-y-3 rounded-xl border border-border/60 p-4">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-11 w-full" />
                    </div>
                </div>
            </div>
        );
    }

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

        // Demo/show product DB-te nai, tai order/payment hobe na — fake
        // success na diye clear error, cart-o clear hobe na.
        if (hasDemoItem) {
            const message =
                'This cart contains demo/show products, which cannot be ordered yet. Please remove the demo items from your cart to place a real order.';
            setError(message);
            toast.error(message);
            return;
        }

        if (hasMixedCurrency) {
            const message =
                'Your cart has products in more than one currency. Please keep products of one currency in the cart, then place the order.';
            setError(message);
            toast.error(message);
            return;
        }
        if (hasQtyOverOne) {
            const message =
                'Each second-hand listing is a single unit, so quantity must be 1. Please set the quantity to 1 in your cart.';
            setError(message);
            toast.error(message);
            return;
        }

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
                // Applied coupon thakle code jabe; backend abar validate kore
                // total theke discount katbe. Demo cart ekhane ashei na.
                couponCode: showCoupon ? appliedCoupon?.code : undefined,
                buyerCountryCode: selectedLocation?.countryCode,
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
            <h1 className="text-2xl font-bold sm:text-3xl"><T k="checkout" /></h1>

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
                        {/log in|login|unauthorized/i.test(error) ? (
                            <div className="mt-3">
                                <Button asChild className="h-11 bg-blue-600 px-5 text-white hover:bg-blue-700">
                                    <Link href="/login?redirect=/checkout">Log in to place your order</Link>
                                </Button>
                                <p className="mt-2 text-xs text-muted-foreground">
                                    Your cart items will stay saved while you log in.
                                </p>
                            </div>
                        ) : null}
                    </div>
                </div>
            ) : null}

            {hasDemoItem ? (
                <div
                    role="alert"
                    className="mt-4 flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    <div className="min-w-0">
                        <p className="font-medium">Demo products in cart</p>
                        <p className="mt-0.5 break-words text-muted-foreground">
                            Demo/show products are for browsing only and cannot be ordered or paid
                            for yet. Remove them from your cart to place a real order with Stripe or
                            bKash.
                        </p>
                        <Link href="/cart" className="mt-1 inline-block font-medium text-primary hover:underline">
                            Go to cart
                        </Link>
                    </div>
                </div>
            ) : null}

            {(hasMixedCurrency || hasQtyOverOne) && !hasDemoItem ? (
                <div
                    role="alert"
                    className="mt-4 flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    <div className="min-w-0">
                        <p className="font-medium">Cart needs a small fix</p>
                        <p className="mt-0.5 break-words text-muted-foreground">
                            {hasMixedCurrency
                                ? 'Products in one order must have the same currency. Remove the other-currency items to continue.'
                                : 'Each second-hand listing is a single unit, so quantity must be 1 for every item.'}
                        </p>
                        <Link href="/cart" className="mt-1 inline-block font-medium text-primary hover:underline">
                            Go to cart
                        </Link>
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
                                <Input id="name" name="name" placeholder="Your name" required minLength={2} autoComplete="name" className="h-11 text-base sm:text-sm" />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="phone">Phone number</Label>
                                <Input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    placeholder="01XXXXXXXXX"
                                    required
                                    minLength={6}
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
                                    minLength={5}
                                    autoComplete="street-address"
                                    className="min-h-24 text-base sm:text-sm"
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="city">City</Label>
                                <Input id="city" name="city" placeholder="Your city" required minLength={2} autoComplete="address-level2" className="h-11 text-base sm:text-sm" />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="postalCode">Postal code (optional)</Label>
                                <Input id="postalCode" name="postalCode" placeholder="1200" autoComplete="postal-code" className="h-11 text-base sm:text-sm" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* payment choice: bKash (BD) vs Stripe (international) */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Payment Method</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                            {PAYMENT_OPTIONS.map((option) => {
                                const selected = paymentMethod === option.value;
                                const disabled = isPaymentOptionDisabled(option.value);
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        aria-pressed={selected}
                                        disabled={disabled}
                                        onClick={() => {
                                            paymentTouched.current = true;
                                            setPaymentMethod(option.value);
                                        }}
                                        className={cn(
                                            'flex min-h-12 w-full items-center gap-3 rounded-lg border px-4 py-3 text-left transition-colors',
                                            selected
                                                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                                : 'border-border hover:bg-muted/50',
                                            disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
                                        )}>
                                        <span className="flex shrink-0 items-center justify-center">
                                            {option.icon}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-sm font-semibold">{option.title}</span>
                                            <span className="block text-xs text-muted-foreground">
                                                {disabled
                                                    ? option.value === 'BKASH'
                                                        ? 'bKash is for Bangladesh (BDT) payment — use Stripe'
                                                        : 'For Bangladesh payment use bKash (BDT)'
                                                    : option.value === 'STRIPE' && chargeCurrency
                                                      ? `Pay ${chargeLabel ?? chargeCurrency} by card`
                                                      : option.value === 'BKASH' && chargeLabel
                                                        ? `Pay ${chargeLabel} via bKash`
                                                        : option.note}
                                            </span>
                                            {option.cardIcons ? (
                                                <CardBrandIcons className="mt-1.5" />
                                            ) : null}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                                                selected ? 'border-primary bg-primary' : 'border-muted-foreground/50',
                                            )}>
                                            {selected && (
                                                <svg viewBox="0 0 12 12" className="h-3 w-3 text-primary-foreground" fill="none">
                                                    <path d="M2.5 6.5 5 9l4.5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                            )}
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
                        <CardTitle><T k="orderSummary" /></CardTitle>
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
                                        {formatPrice(item.price, item.currency)} × {item.qty}
                                    </span>
                                </span>
                                <span className="shrink-0 font-medium">{formatPrice(item.price * item.qty, item.currency)}</span>
                            </div>
                        ))}
                        {Object.entries(subtotals).map(([code, total]) => (
                            <div key={code} className="flex items-center justify-between border-t pt-3 font-semibold">
                                <span>Subtotal{Object.keys(subtotals).length > 1 ? ` (${code})` : ''}</span>
                                <span>{formatPrice(total, code)}</span>
                            </div>
                        ))}
                        {showCoupon && couponCurrency ? (
                            <CouponApply
                                key={couponCurrency}
                                subtotal={couponSubtotal}
                                currency={couponCurrency}
                                onChange={setAppliedCoupon}
                            />
                        ) : (
                            <p className="text-xs text-muted-foreground">
                                {hasDemoItem
                                    ? 'Coupons cannot be applied while demo/show products are in your cart.'
                                    : 'Coupons cannot be applied to a cart with multiple currencies.'}
                            </p>
                        )}
                        {showCoupon && appliedCoupon && couponCurrency ? (
                            <>
                                <div className="flex items-center justify-between text-sm font-medium text-green-700 dark:text-green-500">
                                    <span>Discount ({appliedCoupon.code})</span>
                                    <span>-{formatPrice(appliedCoupon.discountAmount, couponCurrency)}</span>
                                </div>
                                <div className="flex items-center justify-between border-t pt-3 font-semibold">
                                    <span>Total after discount</span>
                                    <span>{formatPrice(appliedCoupon.totalAfterDiscount, couponCurrency)}</span>
                                </div>
                            </>
                        ) : null}
                        {chargeLabel ? (
                            <p className="text-sm font-medium">
                                You will pay {chargeLabel} via{' '}
                                {paymentMethod === 'BKASH' ? 'bKash' : 'Stripe'}.
                            </p>
                        ) : null}
                        <p className="text-xs text-muted-foreground">
                            Delivery charge, if any, is added by the server when the order is placed.
                        </p>
                        <Button type="submit" disabled={isPlacing} className="mt-2 h-11 w-full bg-blue-600 text-white hover:bg-blue-700 sm:h-10">
                            {isPlacing ? (
                                <span className="flex items-center gap-2">
                                    <span aria-hidden="true" className="skeleton-shimmer h-3 w-16 rounded-full" />
                                    Placing order…
                                </span>
                            ) : paymentMethod === 'BKASH' ? (
                                `Place order & pay${chargeLabel ? ` ${chargeLabel}` : ''} with bKash`
                            ) : (
                                `Place order & pay${chargeLabel ? ` ${chargeLabel}` : ''} with Stripe`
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
