import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/orders/order-ui';
import { OrdersTable } from '@/components/orders/orders-table';
import { orderService } from '@/service/order.service';
import { asList, normalizeOrder } from '@/types/order.type';

export const metadata: Metadata = {
    title: 'My Orders | Opperd',
    description: 'View your orders and track their delivery status.',
    robots: { index: false, follow: false },
};

async function OrdersList() {
    const res = await orderService.getMyOrders();
    const orders = asList(res.data, ['orders', 'myOrders']).map(normalizeOrder);

    if (res.error) {
        return (
            <ErrorState
                title="Could not load your orders"
                message={res.error}
                showLogin={res.status === 401}
            />
        );
    }
    if (orders.length === 0) {
        return (
            <EmptyState
                title="No orders yet"
                message="Your placed orders will appear here with tracking updates."
                actionHref="/products"
                actionLabel="Browse products"
            />
        );
    }
    return <OrdersTable orders={orders} />;
}

export default function OrdersPage() {
    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto max-w-5xl px-4 py-6 sm:py-8">
                <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">My Orders</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Track the payment and delivery status of every order you place.
                </p>

                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle>Order History</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Suspense fallback={<ListSkeleton rows={5} />}>
                            <OrdersList />
                        </Suspense>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
