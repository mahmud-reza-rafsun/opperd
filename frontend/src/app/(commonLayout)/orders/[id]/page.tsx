import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, MapPin, Phone, User, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, ListSkeleton, StatusBadge } from '@/components/orders/order-ui';
import { ProductThumb } from '@/components/orders/product-thumb';
import { RetryPayment } from '@/components/orders/retry-payment';
import { orderService } from '@/service/order.service';
import {
    formatDate,
    formatMoney,
    isOrderCancelled,
    normalizeOrder,
    prettyStatus,
    TRACKING_STEPS,
    trackingStepIndex,
} from '@/types/order.type';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
    title: 'Track Order | Opperd',
    description: 'Track the delivery status of your order.',
};

const PAID_STATUSES = ['PAID', 'COMPLETED', 'SUCCESS', 'SUCCEEDED'];

async function OrderDetails({ id }: { id: string }) {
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
    const currentStep = trackingStepIndex(order.status);
    const isPaid = PAID_STATUSES.includes(order.paymentStatus);
    const itemsTotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return (
        <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold sm:text-3xl">Track Order</h1>
                <StatusBadge status={order.status} />
                <StatusBadge status={order.paymentStatus} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
                Order ID: <span className="font-medium break-all text-foreground">{order.id || id}</span>
                {order.createdAt ? <> · Placed {formatDate(order.createdAt)}</> : null}
                {order.paymentMethod ? <> · {prettyStatus(order.paymentMethod)}</> : null}
            </p>

            {!isPaid && !cancelled ? (
                <Card className="mt-6 border-primary/40 bg-primary/5">
                    <CardHeader>
                        <CardTitle>Payment pending</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="mb-4 text-sm text-muted-foreground">
                            This order has not been paid yet. Complete the payment to confirm your order.
                        </p>
                        <RetryPayment orderId={order.id || id} />
                    </CardContent>
                </Card>
            ) : null}

            {/* delivery timeline — current step asol order status theke */}
            <Card className="mt-6">
                <CardHeader>
                    <CardTitle>Delivery Status</CardTitle>
                </CardHeader>
                <CardContent>
                    {cancelled ? (
                        <div className="flex items-start gap-3">
                            <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-destructive" />
                            <div>
                                <p className="font-medium">This order was {prettyStatus(order.status).toLowerCase()}</p>
                                <p className="text-sm text-muted-foreground">
                                    If you already paid, the refund will be processed to your original payment method.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <ol className="flex flex-col">
                            {TRACKING_STEPS.map((step, index) => {
                                const done = index < currentStep || order.status === 'DELIVERED';
                                const current = index === currentStep && order.status !== 'DELIVERED';
                                return (
                                    <li key={step.key} className="relative flex gap-4 pb-8 last:pb-0">
                                        {index < TRACKING_STEPS.length - 1 && (
                                            <span
                                                className={cn(
                                                    'absolute left-4 top-8 h-[calc(100%-2rem)] w-px',
                                                    done ? 'bg-primary' : 'bg-border',
                                                )}
                                            />
                                        )}
                                        <span
                                            className={cn(
                                                'z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium',
                                                done
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : current
                                                      ? 'border-primary bg-primary/10 text-primary ring-4 ring-primary/15'
                                                      : 'border-border bg-muted text-muted-foreground',
                                            )}>
                                            {done ? <Check className="h-4 w-4" /> : index + 1}
                                        </span>
                                        <div className="min-w-0 pt-1">
                                            <p className={cn('font-medium break-words', !done && !current && 'text-muted-foreground')}>
                                                {step.label}
                                                {current ? <span className="ml-2 text-xs font-medium text-primary">Current</span> : null}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {done
                                                    ? 'Completed'
                                                    : current
                                                      ? order.status === 'OUT_FOR_DELIVERY'
                                                          ? 'Out for delivery — arriving soon.'
                                                          : 'In progress'
                                                      : 'Upcoming'}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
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
                                <ProductThumb src={item.image} alt={item.title} />
                                <div className="min-w-0 flex-1">
                                    <p className="line-clamp-2 break-words font-medium">{item.title}</p>
                                    <p className="text-muted-foreground">
                                        {formatMoney(item.price)} × {item.quantity}
                                    </p>
                                </div>
                                <p className="shrink-0 font-medium">{formatMoney(item.price * item.quantity)}</p>
                            </div>
                        ))
                    )}

                    <div className="flex flex-col gap-2 border-t pt-3 text-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Subtotal</span>
                            <span>{formatMoney(order.subtotal ?? itemsTotal)}</span>
                        </div>
                        {order.deliveryCharge ? (
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Delivery charge</span>
                                <span>{formatMoney(order.deliveryCharge)}</span>
                            </div>
                        ) : null}
                        <div className="flex items-center justify-between text-base font-semibold">
                            <span>Total</span>
                            <span>{formatMoney(order.total || itemsTotal)}</span>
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
                                {order.shippingName}
                            </p>
                        ) : null}
                        {order.shippingPhone ? (
                            <p className="flex items-center gap-2">
                                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                                {order.shippingPhone}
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
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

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
                    <OrderDetails id={id} />
                </Suspense>
            </div>
        </main>
    );
}
