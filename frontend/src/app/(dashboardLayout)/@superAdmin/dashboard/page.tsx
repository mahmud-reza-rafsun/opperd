import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Boxes, Clock, Package, PackageX, ShoppingBag, TrendingUp, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardsSkeleton, EmptyState, ErrorState, ListSkeleton } from "@/components/orders/order-ui";
import { dashboardService } from "@/service/dashboard.service";
import {
    asList,
    COMMISSION_RATE,
    normalizeOrder,
    normalizeProduct,
    pickNumber,
    unwrap,
} from "@/types/order.type";
import { AdminOrdersTable, AdminProductsTable } from "../../_components/Admin/AdminTables";
import Price from "@/components/currency/Price";

export const metadata: Metadata = {
    title: "Admin — Overview",
    description: "Opperd admin overview: users, products, orders, revenue and commission.",
};

function StatCard({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: React.ReactNode; hint: string }) {
    return (
        <Card>
            <CardContent className="flex flex-col gap-1">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-gradient text-white shadow-sm sm:h-9 sm:w-9">{icon}</div>
                <p className="mt-2 text-sm font-medium text-muted-foreground">{label}</p>
                <p className="text-lg font-semibold tracking-tight break-words sm:text-2xl">{value}</p>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </CardContent>
        </Card>
    );
}

async function AdminOverview() {
    const [overviewRes, usersRes, productsRes] = await Promise.all([
        dashboardService.getAdminDashboard(),
        dashboardService.getAdminUsers(),
        dashboardService.getAdminProducts(),
    ]);

    const overview = unwrap(overviewRes.data) ?? {};
    const stats = overview.stats ?? overview.overview ?? overview.summary ?? overview;

    const users = asList(usersRes.data, ["users"]).length;
    const products = asList(productsRes.data, ["products"]).map(normalizeProduct);
    const orders = asList(overview, ["orders", "recentOrders", "allOrders"]).map(normalizeOrder);

    const totalUsers = pickNumber(stats.totalUsers, stats.usersCount, stats.users) || users;
    const totalProducts = pickNumber(stats.totalProducts, stats.productsCount, stats.products) || products.length;
    const totalOrders = pickNumber(stats.totalOrders, stats.ordersCount, stats.orders) || orders.length;
    const revenue = pickNumber(stats.totalRevenue, stats.revenue, stats.grossRevenue);
    const commission =
        pickNumber(stats.totalCommission, stats.commission, stats.platformCommission, stats.commissionAmount) ||
        revenue * COMMISSION_RATE;

    const pendingProducts = products.filter((product) =>
        ["PENDING", "PENDING_REVIEW", "IN_REVIEW", "DRAFT"].includes(product.status),
    );
    const soldQuantity = pickNumber(stats.totalSoldQuantity, stats.soldQuantity);
    const stockQuantity = pickNumber(stats.totalStockQuantity, stats.stockQuantity);
    const outOfStock = pickNumber(stats.outOfStockProducts);
    const unavailable = pickNumber(stats.unavailableProducts);
    const pendingOrders = pickNumber(stats.pendingOrders);
    const needsLogin = overviewRes.status === 401;

    if (overviewRes.error && usersRes.error && productsRes.error) {
        return (
            <Card>
                <CardContent>
                    <ErrorState
                        title="Could not load the admin dashboard"
                        message={overviewRes.error}
                        showLogin={needsLogin}
                    />
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard icon={<Users className="h-5 w-5" />} label="Users" value={String(totalUsers)} hint="Registered accounts" />
                <StatCard
                    icon={<Package className="h-5 w-5" />}
                    label="Products"
                    value={String(totalProducts)}
                    hint={`${outOfStock} stock out · ${unavailable} not available`}
                />
                <StatCard icon={<ShoppingBag className="h-5 w-5" />} label="Orders" value={String(totalOrders)} hint="Total placed" />
                <StatCard
                    icon={<TrendingUp className="h-5 w-5" />}
                    label="Revenue"
                    value={revenue ? <Price amount={revenue} /> : "—"}
                    hint="Gross sales amount"
                />
                <StatCard
                    icon={<TrendingUp className="h-5 w-5" />}
                    label="Items sold"
                    value={String(soldQuantity)}
                    hint="Paid order quantity"
                />
                <StatCard
                    icon={<Boxes className="h-5 w-5" />}
                    label="Stock quantity"
                    value={String(stockQuantity)}
                    hint="Total units in stock"
                />
                <StatCard
                    icon={<PackageX className="h-5 w-5" />}
                    label="Stock out"
                    value={String(outOfStock)}
                    hint={`${unavailable} not available`}
                />
                <StatCard
                    icon={<Clock className="h-5 w-5" />}
                    label="Pending orders"
                    value={String(pendingOrders)}
                    hint="Waiting for payment"
                />
                <StatCard
                    icon={<Wallet className="h-5 w-5" />}
                    label="Commission"
                    value={commission ? <Price amount={commission} /> : "—"}
                    hint="Platform share (10%)"
                />
            </div>

            {overviewRes.error ? (
                <Card>
                    <CardContent>
                        <ErrorState message={`Overview stats could not be loaded: ${overviewRes.error}`} showLogin={needsLogin} />
                    </CardContent>
                </Card>
            ) : null}

            <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                    <CardTitle>Products waiting for approval</CardTitle>
                    <Button asChild variant="outline" size="sm" className="h-9 px-3 sm:h-8">
                        <Link href="/manage-products">Manage products</Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    {productsRes.error ? (
                        <ErrorState message={productsRes.error} showLogin={productsRes.status === 401} />
                    ) : pendingProducts.length === 0 ? (
                        <EmptyState title="Nothing waiting" message="No products are waiting for approval right now." />
                    ) : (
                        <AdminProductsTable products={pendingProducts} />
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                    <CardTitle>Recent orders</CardTitle>
                    <Button asChild variant="outline" size="sm" className="h-9 px-3 sm:h-8">
                        <Link href="/manage-orders">Manage orders</Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    {orders.length === 0 ? (
                        <EmptyState
                            title="No orders returned"
                            message="The admin dashboard API did not return any orders yet."
                        />
                    ) : (
                        <AdminOrdersTable orders={orders.slice(0, 10)} />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

export default function Page() {
    return (
        <main className="mx-auto w-full max-w-[100rem] px-3 py-6 sm:px-5 sm:py-8 lg:px-6">
            <h1 className="mb-4 text-xl font-semibold tracking-tight sm:mb-6 sm:text-2xl">Admin Overview</h1>
            <Suspense
                fallback={
                    <div className="space-y-4 sm:space-y-6" aria-label="Loading admin overview">
                        <CardsSkeleton cards={5} />
                        <ListSkeleton rows={4} />
                    </div>
                }>
                <AdminOverview />
            </Suspense>
        </main>
    );
}
