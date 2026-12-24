import type { Metadata } from "next";
import { Suspense } from "react";
import { CardsSkeleton, ListSkeleton } from "@/components/orders/order-ui";
import Dashboard from "../../_components/Customer/Dashboard/Dashboard";

export const metadata: Metadata = {
    title: "My dashboard",
    description: "Your Opperd dashboard: listings, orders, sales and earnings.",
};

function DashboardSkeleton() {
    return (
        <div className="space-y-4 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-7 lg:px-8" aria-label="Loading dashboard">
            <CardsSkeleton cards={5} />
            <ListSkeleton rows={4} />
            <ListSkeleton rows={3} />
        </div>
    );
}

export default function Page() {
    return (
        <Suspense fallback={<DashboardSkeleton />}>
            <Dashboard />
        </Suspense>
    );
}
