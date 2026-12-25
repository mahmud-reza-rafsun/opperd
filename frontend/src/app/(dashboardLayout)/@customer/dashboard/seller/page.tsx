import type { Metadata } from "next";
import { Suspense } from "react";
import { CardsSkeleton, ListSkeleton } from "@/components/orders/order-ui";
import SellerDashboard from "../../../_components/Customer/Seller/SellerDashboard";

export const metadata: Metadata = {
    title: "Seller dashboard",
    description: "Your Opperd seller account: shop, products, sales, earnings and payout.",
};

function SellerSkeleton() {
    return (
        <div className="space-y-4 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-7 lg:px-8" aria-label="Loading seller dashboard">
            <ListSkeleton rows={2} />
            <CardsSkeleton cards={4} />
            <ListSkeleton rows={4} />
        </div>
    );
}

export default function Page() {
    return (
        <Suspense fallback={<SellerSkeleton />}>
            <SellerDashboard />
        </Suspense>
    );
}
