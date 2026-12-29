import type { Metadata } from "next";
import { Suspense } from "react";
import { ErrorState, ListSkeleton } from "@/components/orders/order-ui";
import { sellerService } from "@/service/seller.service";
import { normalizeAdminSellers } from "@/types/seller.type";
import SellersAdmin from "../../_components/Admin/SellersAdmin";

export const metadata: Metadata = {
    title: "Admin — Sellers",
    description: "Manage Opperd seller accounts, KYC verification and payout requests.",
};

async function SellersList() {
    const res = await sellerService.adminList();
    if (res.error) {
        return <ErrorState message={res.error} showLogin={res.status === 401} />;
    }
    const { sellers, payoutRequests } = normalizeAdminSellers(res.data);
    return <SellersAdmin sellers={sellers} payoutRequests={payoutRequests} />;
}

export default function Page() {
    return (
        <main className="mx-auto w-full max-w-[100rem] px-3 py-6 sm:px-5 sm:py-8 lg:px-6">
            <h1 className="mb-4 text-xl font-semibold tracking-tight sm:mb-6 sm:text-2xl">Sellers</h1>
            <Suspense fallback={<ListSkeleton rows={6} />}>
                <SellersList />
            </Suspense>
        </main>
    );
}
