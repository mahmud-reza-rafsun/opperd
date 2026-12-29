import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/orders/order-ui";
import { orderService } from "@/service/order.service";
import { asList, normalizeOrder, unwrap } from "@/types/order.type";
import { AdminOrdersTable } from "../../_components/Admin/AdminTables";

export const metadata: Metadata = {
    title: "Admin — Orders",
    description: "Manage Opperd orders and update their tracking status.",
};

async function OrdersList() {
    // Admin orders list: GET /orders (dashboard/admin shudhu recent 10 dey),
    // status update PATCH /orders/:id/status diye hoy.
    const res = await orderService.getAllOrders();
    const orders = asList(unwrap(res.data) ?? {}, ["orders"]).map(normalizeOrder);

    if (res.error) {
        return <ErrorState message={res.error} showLogin={res.status === 401} />;
    }
    if (orders.length === 0) {
        return (
            <EmptyState
                title="No orders returned"
                message="No orders have been placed yet. Orders will appear here with tracking status controls."
            />
        );
    }
    return <AdminOrdersTable orders={orders} />;
}

export default function Page() {
    return (
        <main className="mx-auto w-full max-w-[100rem] px-3 py-6 sm:px-5 sm:py-8 lg:px-6">
            <h1 className="mb-4 text-xl font-semibold tracking-tight sm:mb-6 sm:text-2xl">Orders</h1>
            <Card>
                <CardHeader>
                    <CardTitle>All orders</CardTitle>
                </CardHeader>
                <CardContent>
                    <Suspense fallback={<ListSkeleton rows={6} />}>
                        <OrdersList />
                    </Suspense>
                </CardContent>
            </Card>
        </main>
    );
}
