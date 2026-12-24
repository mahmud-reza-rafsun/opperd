import Link from "next/link";
import {
    BadgeCheck,
    Clock,
    Package,
    ShoppingBag,
    TrendingUp,
    Wallet,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, ErrorState, StatusBadge } from "@/components/orders/order-ui";
import { OrdersTable } from "@/components/orders/orders-table";
import { dashboardService } from "@/service/dashboard.service";
import { orderService } from "@/service/order.service";
import { userService } from "@/service/user.service";
import {
    asList,
    COMMISSION_RATE,
    formatDate,
    formatMoney,
    normalizeOrder,
    normalizeProduct,
    normalizeSale,
    pickNumber,
    pickString,
    unwrap,
} from "@/types/order.type";
import MyProducts from "../MyProducts/MyProducts";
import SalesHistory from "../PaymentHistory/PaymentHistory";

function StatCard({
    icon,
    label,
    value,
    hint,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    hint: string;
}) {
    return (
        <Card>
            <CardContent className="flex flex-col gap-1">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    {icon}
                </div>
                <p className="mt-2 text-sm font-medium text-muted-foreground">{label}</p>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </CardContent>
        </Card>
    );
}

export default async function CustomerDashboard() {
    const [dashboardRes, ordersRes, meRes] = await Promise.all([
        dashboardService.getCustomerDashboard(),
        orderService.getMyOrders(),
        userService.getMe(),
    ]);

    const dashboard = unwrap(dashboardRes.data) ?? {};
    const stats = dashboard.stats ?? dashboard.overview ?? dashboard.summary ?? {};

    const products = asList(dashboard, ["products", "myProducts", "listings", "myListings"]).map(normalizeProduct);

    // orders: /orders/my primary, dashboard payload fallback
    const orders = ordersRes.error
        ? asList(dashboard, ["orders", "myOrders", "recentOrders"]).map(normalizeOrder)
        : asList(ordersRes.data, ["orders", "myOrders"]).map(normalizeOrder);

    // sales: API sales list, na thakle SOLD product theke derive (real data thekei)
    let sales = asList(dashboard, ["sales", "mySales", "soldProducts"]).map(normalizeSale);
    if (sales.length === 0) {
        sales = products
            .filter((product) => product.status === "SOLD")
            .map((product) =>
                normalizeSale({ id: product.id, title: product.title, price: product.price, createdAt: product.createdAt }),
            );
    }

    // Backend contract: summary.earnings { totalGross, totalCommission,
    // totalEarning, pendingEarning, availableEarning }; dashboard.earnings
    // holo recent earning list, summary.totalSales holo sales count (taka na).
    const earnings =
        stats.earnings && !Array.isArray(stats.earnings) ? stats.earnings : {};
    const grossSales =
        pickNumber(earnings.totalGross, earnings.gross, earnings.grossSales) ||
        sales.reduce((sum, sale) => sum + sale.gross, 0);
    const commission =
        pickNumber(earnings.totalCommission, earnings.commission, earnings.commissionAmount) ||
        grossSales * COMMISSION_RATE;
    const sellerEarnings =
        pickNumber(earnings.totalEarning, earnings.sellerAmount, earnings.netEarnings) ||
        grossSales - commission;

    const profile = unwrap(meRes.data) ?? dashboard.profile ?? dashboard.user ?? null;
    const profileName = pickString(profile?.name);
    const profileEmail = pickString(profile?.email);
    const profileImage = pickString(profile?.image, profile?.avatarUrl, profile?.avatar);
    const profileRole = pickString(profile?.role, "CUSTOMER");
    const memberSince = pickString(profile?.createdAt);

    const pendingOrders = orders.filter((order) =>
        ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY"].includes(order.status),
    ).length;
    const activeListings = products.filter((product) => product.status === "ACTIVE").length;

    const dashboardFailed = Boolean(dashboardRes.error);
    const ordersFailed = Boolean(ordersRes.error) && orders.length === 0;
    const needsLogin = dashboardRes.status === 401 || ordersRes.status === 401;

    if (dashboardFailed && ordersFailed && !profile) {
        return (
            <div className="px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
                <Card>
                    <CardContent>
                        <ErrorState
                            title="Could not load your dashboard"
                            message={dashboardRes.error || ordersRes.error || "Please try again."}
                            showLogin={needsLogin}
                        />
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-4 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-7 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold sm:text-2xl">
                        {profileName ? `Welcome back, ${profileName}` : "My Dashboard"}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Your listings, orders, sales and earnings in one place.
                    </p>
                </div>
                <Button asChild className="h-11 px-5 sm:h-9">
                    <Link href="/sell">Sell a product</Link>
                </Button>
            </div>

            {/* summary cards — sob value API data theke */}
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
                <StatCard
                    icon={<Package className="h-5 w-5" />}
                    label="My listings"
                    value={String(pickNumber(stats.totalProducts) || products.length)}
                    hint={`${activeListings} active`}
                />
                <StatCard
                    icon={<ShoppingBag className="h-5 w-5" />}
                    label="My orders"
                    value={String(pickNumber(stats.totalOrders) || orders.length)}
                    hint="Total placed"
                />
                <StatCard
                    icon={<Clock className="h-5 w-5" />}
                    label="In progress"
                    value={String(pendingOrders)}
                    hint="Orders on the way"
                />
                <StatCard
                    icon={<TrendingUp className="h-5 w-5" />}
                    label="Total sales"
                    value={formatMoney(grossSales)}
                    hint={`${pickNumber(stats.totalSales) || sales.length} item${(pickNumber(stats.totalSales) || sales.length) === 1 ? "" : "s"} sold`}
                />
                <StatCard
                    icon={<Wallet className="h-5 w-5" />}
                    label="Your earnings"
                    value={formatMoney(sellerEarnings)}
                    hint={`After 10% commission (${formatMoney(commission)})`}
                />
            </div>

            {/* my posted products */}
            <Card id="my-products" className="scroll-mt-24">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                    <CardTitle>My Products</CardTitle>
                    <Button asChild variant="outline" size="sm" className="h-9 px-3 sm:h-8">
                        <Link href="/sell">Post a product</Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    {dashboardFailed ? (
                        <ErrorState message={dashboardRes.error || "Could not load your products."} showLogin={needsLogin} />
                    ) : products.length === 0 ? (
                        <EmptyState
                            title="No products posted yet"
                            message="Post a product and Opperd will sell it for you. You receive the sale amount after a 10% platform commission."
                            actionHref="/sell"
                            actionLabel="Sell a product"
                        />
                    ) : (
                        <MyProducts products={products} />
                    )}
                </CardContent>
            </Card>

            {/* my orders */}
            <Card id="my-orders" className="scroll-mt-24">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                    <CardTitle>My Orders</CardTitle>
                    <Button asChild variant="outline" size="sm" className="h-9 px-3 sm:h-8">
                        <Link href="/orders">View all orders</Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    {ordersFailed ? (
                        <ErrorState message={ordersRes.error || "Could not load your orders."} showLogin={needsLogin} />
                    ) : orders.length === 0 ? (
                        <EmptyState
                            title="No orders yet"
                            message="Orders you place will appear here with tracking updates."
                            actionHref="/products"
                            actionLabel="Browse products"
                        />
                    ) : (
                        <OrdersTable orders={orders} pageSize={5} />
                    )}
                </CardContent>
            </Card>

            {/* sales + earnings */}
            <Card id="sales-earnings" className="scroll-mt-24">
                <CardHeader>
                    <CardTitle>Sales &amp; Earnings</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="mb-5 grid grid-cols-1 gap-3 min-[480px]:grid-cols-3">
                        <div className="rounded-lg bg-muted/60 p-4">
                            <p className="text-xs font-medium text-muted-foreground">Gross sales</p>
                            <p className="mt-1 text-xl font-bold">{formatMoney(grossSales)}</p>
                        </div>
                        <div className="rounded-lg bg-muted/60 p-4">
                            <p className="text-xs font-medium text-muted-foreground">Platform commission (10%)</p>
                            <p className="mt-1 text-xl font-bold">−{formatMoney(commission)}</p>
                        </div>
                        <div className="rounded-lg bg-primary/10 p-4">
                            <p className="text-xs font-medium text-muted-foreground">You receive</p>
                            <p className="mt-1 text-xl font-bold text-primary">{formatMoney(sellerEarnings)}</p>
                        </div>
                    </div>
                    {dashboardFailed ? (
                        <ErrorState message={dashboardRes.error || "Could not load your sales."} showLogin={needsLogin} />
                    ) : sales.length === 0 ? (
                        <EmptyState
                            title="No sales yet"
                            message="When one of your products sells, the sale amount, commission and your payout will show here."
                        />
                    ) : (
                        <SalesHistory sales={sales} />
                    )}
                </CardContent>
            </Card>

            {/* profile */}
            <Card id="profile" className="scroll-mt-24">
                <CardHeader>
                    <CardTitle>Profile</CardTitle>
                </CardHeader>
                <CardContent>
                    {profile ? (
                        <div className="flex flex-wrap items-center gap-4">
                            <Avatar className="h-16 w-16">
                                {profileImage ? <AvatarImage src={profileImage} alt={profileName || "Profile"} /> : null}
                                <AvatarFallback className="bg-primary/10 text-lg font-semibold text-primary">
                                    {(profileName || profileEmail || "?").charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                                <p className="flex flex-wrap items-center gap-2 font-semibold">
                                    {profileName || "—"}
                                    <StatusBadge status={profileRole} />
                                </p>
                                <p className="break-all text-sm text-muted-foreground">{profileEmail || "—"}</p>
                                {memberSince ? (
                                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                        <BadgeCheck className="h-3.5 w-3.5" />
                                        Member since {formatDate(memberSince)}
                                    </p>
                                ) : null}
                            </div>
                        </div>
                    ) : (
                        <ErrorState
                            message={meRes.error || "Could not load your profile."}
                            showLogin={needsLogin}
                        />
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
