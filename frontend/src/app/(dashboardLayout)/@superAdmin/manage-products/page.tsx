import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/orders/order-ui";
import { dashboardService } from "@/service/dashboard.service";
import { asList, normalizeProduct } from "@/types/order.type";
import { AdminProductsTable } from "../../_components/Admin/AdminTables";

export const metadata: Metadata = {
    title: "Admin — Products",
    description: "Review, approve and manage products posted on Opperd.",
};

async function ProductsList() {
    const res = await dashboardService.getAdminProducts();
    const products = asList(res.data, ["products"]).map(normalizeProduct);

    if (res.error) {
        return <ErrorState message={res.error} showLogin={res.status === 401} />;
    }
    if (products.length === 0) {
        return (
            <EmptyState
                title="No products yet"
                message="Products posted by sellers will appear here for review and approval."
            />
        );
    }
    return <AdminProductsTable products={products} />;
}

export default function Page() {
    return (
        <main className="mx-auto w-full max-w-[100rem] px-3 py-6 sm:px-5 sm:py-8 lg:px-6">
            <h1 className="mb-4 text-xl font-semibold tracking-tight sm:mb-6 sm:text-2xl">Products</h1>
            <Card>
                <CardHeader>
                    <CardTitle>All products</CardTitle>
                </CardHeader>
                <CardContent>
                    <Suspense fallback={<ListSkeleton rows={6} />}>
                        <ProductsList />
                    </Suspense>
                </CardContent>
            </Card>
        </main>
    );
}
