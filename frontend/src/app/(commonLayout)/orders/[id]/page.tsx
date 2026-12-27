import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, MapPin, Phone, User, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, ListSkeleton, StatusBadge } from '@/components/orders/order-ui';
import { ProductThumb } from '@/components/orders/product-thumb';
import { RetryPayment } from '@/components/orders/retry-payment';
import { OrderTimeline } from '@/components/orders/order-timeline';
import { orderService } from '@/service/order.service';
import {
    formatDate,
    formatDateTime,
    isOrderCancelled,
    normalizeOrder,
    prettyStatus,
} from '@/types/order.type';
import Price from "@/components/currency/Price";

export const metadata: Metadata = {
    title: 'Track Order | Opperd',
    description: 'Track the delivery status of your order.',
    robots: { index: false, follow: false },
};

const PAID_STATUSES = ['PAID', 'COMPLETED', 'SUCCESS', 'SUCCEEDED'];

async function OrderDetails({ id, payment }: { id: string; payment?: string }) {
    const res = await orderService.getOrderById(id);

    if (res.error || !res.data) {
        return (
            <Card className="mt-6">
                <CardContent>
                    <ErrorState
                        title={res.status === 404 ? 'Order not found' : 'Could not load this order'}
                        message={
                            res.status === 404
                                ? 'This order does not exist, or it does not belong to your account.'
                                : res.error || 'Please try again.'
                        }
                        showLogin={res.status === 401}
                    />
                </CardContent>
            </Card>
        );
    }

    const order = normalizeOrder(res.data);
    const cancelled = isOrderCancelled(order.status);
    const isPaid = PAID_STATUSES.includes(order.paymentStatus);
    const itemsTotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return (
        <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Track Order</h1>
                <StatusBadge status={order.status} />
                <StatusBadge status={order.paymentStatus} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
                Order ID: <span className="font-medium break-all text-foreground">{order.id || id}</span>
                {order.createdAt ? <> · Placed {formatDate(order.createdAt)}</> : null}
                {order.paymentMethod ? <> · {prettyStatus(order.paymentMethod)}</> : null}
                {order.trackingNumber ? (
                    <>
                        {' '}
                        · Tracking:{' '}
                        <span className="font-medium break-all text-foreground">{order.trackingNumber}</span>
                    </>
                ) : null}
                {order.updatedAt ? <> · Last updated {formatDateTime(order.updatedAt)}</> : null}
            </p>

            {payment === 'success' ? (
                <div
                    role="status"
                    className="mt-6 flex items-start gap-3 rounded-lg border border-emerald-600/40 bg-emerald-50 px-4 py-3 text-sm dark:bg-emerald-950/30">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <p className="min-w-0 break-words">
                        {isPaid
                            ? 'Payment successful — your order is confirmed.'
                            : 'Payment submitted. Confirmation can take a moment — please refresh this page shortly before paying again.'}
                    </p>
                </div>
            ) : payment === 'cancelled' || payment === 'failed' ? (
                <div
                    role="alert"
                    className="mt-6 flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-sm">
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    <p className="min-w-0 break-words">
                        {payment === 'cancelled'
                            ? 'Payment was cancelled. No payment was taken — you can try again below.'
                            : 'Payment did not go through. No payment was taken — you can try again below.'}
                    </p>
                </div>
            ) : null}

            {!isPaid && !cancelled ? (
                <Card className="mt-6 ring-primary/30 bg-primary/5">
                    <CardHeader>
                        <CardTitle>Payment pending</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="mb-4 text-sm text-muted-foreground">
                            This order has not been paid yet. Complete the payment to confirm your order.
                        </p>
                        <RetryPayment orderId={order.id || id} currency={order.currency} total={order.total} chargedAmount={order.chargedAmount} chargedCurrency={order.chargedCurrency} />
                    </CardContent>
                </Card>
            ) : null}

            {/* delivery timeline — proti dhaper somoy shoho, status history theke */}
            <Card className="mt-6">
                <CardHeader>
                    <CardTitle>Delivery Status</CardTitle>
                </CardHeader>
                <CardContent>
                    <OrderTimeline order={order} />
                </CardContent>
            </Card>

            {/* order items */}
            <Card className="mt-6">
                <CardHeader>
                    <CardTitle>Order Items</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                    {order.items.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No item details were returned for this order.</p>
                    ) : (
                        order.items.map((item) => (
                            <div key={item.id} className="flex items-center gap-3 text-sm sm:gap-4">
                                {item.productId ? (
                                    <Link href={`/products/${item.productId}`} aria-label={item.title} className="shrink-0 rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
                                        <ProductThumb src={item.image} alt={item.title} />
                                    </Link>
                                ) : (
                                    <ProductThumb src={item.image} alt={item.title} />
                                )}
                                <div className="min-w-0 flex-1">
                                    {item.productId ? (
                                        <Link href={`/products/${item.productId}`} className="line-clamp-2 break-words font-medium hover:text-primary hover:underline">
                                            {item.title}
                                        </Link>
                                    ) : (
                                        <p className="line-clamp-2 break-words font-medium">{item.title}</p>
                                    )}
                                    <p className="text-muted-foreground">
                                        <Price amount={item.price} currency={order.currency} /> × {item.quantity}
                                    </p>
                                </div>
                                <p className="shrink-0 font-medium"><Price amount={item.price * item.quantity} currency={order.currency} /></p>
                            </div>
                        ))
                    )}

                    <div className="flex flex-col gap-2 border-t pt-3 text-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Subtotal</span>
                            <span><Price amount={order.subtotal ?? itemsTotal} currency={order.currency} /></span>
                        </div>
                        {order.deliveryCharge ? (
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Delivery charge</span>
                                <span><Price amount={order.deliveryCharge} currency={order.currency} /></span>
                            </div>
                        ) : null}
                        {order.discountAmount ? (
                            <div className="flex items-center justify-between font-medium text-green-700 dark:text-green-500">
                                <span>
                                    Discount{order.couponCode ? ` (${order.couponCode})` : ''}
                                </span>
                                <span>-<Price amount={order.discountAmount} currency={order.currency} /></span>
                            </div>
                        ) : null}
                        <div className="flex items-center justify-between text-base font-medium">
                            <span>Total</span>
                            <span><Price amount={order.total || itemsTotal} currency={order.currency} /></span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* shipping info */}
            {order.shippingName || order.shippingAddress || order.shippingPhone ? (
                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>Delivery Address</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2 text-sm">
                        {order.shippingName ? (
                            <p className="flex items-center gap-2">
                                <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <span className="min-w-0 break-words">{order.shippingName}</span>
                            </p>
                        ) : null}
                        {order.shippingPhone ? (
                            <p className="flex items-center gap-2">
                                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <span className="min-w-0 break-all">{order.shippingPhone}</span>
                            </p>
                        ) : null}
                        {order.shippingAddress ? (
                            <p className="flex items-start gap-2">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                <span className="break-words">
                                    {order.shippingAddress}
                                    {order.shippingCity ? `, ${order.shippingCity}` : ''}
                                </span>
                            </p>
                        ) : null}
                    </CardContent>
                </Card>
            ) : null}
        </>
    );
}

export default async function OrderTrackingPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ payment?: string }>;
}) {
    const { id } = await params;
    const { payment } = await searchParams;

    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto max-w-3xl px-4 py-6 sm:py-8">
                <Button asChild variant="ghost" size="sm" className="-ml-2 h-10 px-3 sm:h-8">
                    <Link href="/orders">
                        <ArrowLeft className="h-4 w-4" />
                        Back to orders
                    </Link>
                </Button>

                <Suspense
                    fallback={
                        <div className="mt-6" aria-label="Loading order">
                            <ListSkeleton rows={5} />
                        </div>
                    }>
                    <OrderDetails id={id} payment={payment} />
                </Suspense>
            </div>
        </main>
    );
}
