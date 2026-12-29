import Link from "next/link";
import {
    BadgeCheck,
    Clock,
    MapPin,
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
import { accountService } from "@/service/account.service";
import { dashboardService } from "@/service/dashboard.service";
import { userService } from "@/service/user.service";
import {
    asList,
    COMMISSION_RATE,
    formatDate,
    normalizeOrder,
    normalizeProduct,
    normalizeSale,
    pickNumber,
    pickString,
    unwrap,
} from "@/types/order.type";
import MyProducts from "../MyProducts/MyProducts";
import SalesHistory from "../PaymentHistory/PaymentHistory";
import Price from "@/components/currency/Price";

function StatCard({
    icon,
    label,
    value,
    hint,
}: {
    icon: React.ReactNode;
    label: string;
    value: React.ReactNode;
    hint: React.ReactNode;
}) {
    return (
        <Card>
            <CardContent className="flex flex-col gap-1">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-gradient text-white shadow-sm sm:h-9 sm:w-9">
                    {icon}
                </div>
                <p className="mt-2 text-sm font-medium text-muted-foreground">{label}</p>
                <p className="text-lg font-semibold tracking-tight break-words sm:text-2xl">{value}</p>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </CardContent>
        </Card>
    );
}

export default async function CustomerDashboard() {
    // Settings theke username/bio ashe; endpoint fail hole profile
    // header ager me/dashboard data diyei cholbe, page bhangbe na.
    // Orders dashboard payload-ei ache — alada /orders/my call bad,
    // ekta backend round-trip kom. getMe layout-er sathe dedupe hoy.
    const [dashboardRes, meRes, settingsRes] = await Promise.all([
        dashboardService.getCustomerDashboard(),
        userService.getMe(),
        accountService.getSettings(),
    ]);

    const dashboard = unwrap(dashboardRes.data) ?? {};
    const stats = dashboard.stats ?? dashboard.overview ?? dashboard.summary ?? {};

    const products = asList(dashboard, ["products", "myProducts", "listings", "myListings"]).map(normalizeProduct);

    const orders = asList(dashboard, ["orders", "myOrders", "recentOrders"]).map(normalizeOrder);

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
    const account = settingsRes.data;
    const profileName = pickString(account?.name, profile?.name);
    const profileEmail = pickString(account?.email, profile?.email);
    const profileImage = pickString(account?.image, profile?.image, profile?.avatarUrl, profile?.avatar);
    const profileRole = pickString(account?.role, profile?.role, "CUSTOMER");
    const memberSince = pickString(account?.createdAt, profile?.createdAt);
    const username = pickString(account?.username, profile?.username);
    const bio = pickString(account?.bio, profile?.bio);
    const profileLocation = [pickString(account?.city), pickString(account?.countryName)]
        .filter(Boolean)
        .join(", ");

    const pendingOrders = orders.filter((order) =>
        ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY"].includes(order.status),
    ).length;
    const activeListings =
        pickNumber(stats.activeProducts) ||
        products.filter((product) => product.status === "ACTIVE").length;
    const outOfStockListings =
        pickNumber(stats.outOfStockProducts) ||
        products.filter((product) => product.status === "OUT_OF_STOCK").length;
    const soldCount = pickNumber(stats.totalSales) || sales.length;
    const totalProducts = pickNumber(stats.totalProducts) || products.length;
    const totalOrders = pickNumber(stats.totalOrders) || orders.length;

    const dashboardFailed = Boolean(dashboardRes.error);
    const ordersFailed = dashboardFailed && orders.length === 0;
    const needsLogin = dashboardRes.status === 401;

    if (dashboardFailed && ordersFailed && !profile) {
        return (
            <div className="mx-auto w-full max-w-[100rem] px-3 py-5 sm:px-5 sm:py-7 lg:px-6">
                <Card>
                    <CardContent>
                        <ErrorState
                            title="Could not load your dashboard"
                            message={dashboardRes.error || "Please try again."}
                            showLogin={needsLogin}
                        />
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-[100rem] space-y-4 px-3 py-5 sm:space-y-6 sm:px-5 sm:py-7 lg:px-6">
            {/* Profile header — feed-profile vibe, Opperd blue ring.
                Sob stat asol dashboard data theke. */}
            <Card id="profile" className="scroll-mt-24">
                <CardContent>
                    <div className="flex items-center gap-4 sm:gap-6">
                        <span className="shrink-0 rounded-full bg-gradient-to-tr from-blue-700 via-blue-500 to-sky-300 p-[3px]">
                            <Avatar className="h-16 w-16 ring-4 ring-background min-[420px]:h-20 min-[420px]:w-20 sm:h-24 sm:w-24">
                                {profileImage ? <AvatarImage src={profileImage} alt={profileName || "Profile"} /> : null}
                                <AvatarFallback className="bg-blue-50 text-xl font-semibold text-blue-700 sm:text-2xl dark:bg-blue-950 dark:text-blue-300">
                                    {(profileName || profileEmail || "?").charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                        </span>
                        <dl className="grid min-w-0 flex-1 grid-cols-4 gap-2 text-center">
                            {[
                                { label: "Products", value: String(totalProducts) },
                                { label: "Orders", value: String(totalOrders) },
                                { label: "Sold", value: String(soldCount) },
                                { label: "Earnings", value: <Price amount={sellerEarnings} /> },
                            ].map((stat) => (
                                <div key={stat.label} className="min-w-0">
                                    <dd className="truncate text-sm font-semibold sm:text-xl" title={typeof stat.value === "string" ? stat.value : undefined}>{stat.value}</dd>
                                    <dt className="truncate text-[11px] text-muted-foreground sm:text-xs">{stat.label}</dt>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <div className="mt-4 min-w-0">
                        <h1 className="flex flex-wrap items-center gap-2 text-lg font-semibold tracking-tight break-words sm:text-xl">
                            {profileName || "My Dashboard"}
                            <StatusBadge status={profileRole} />
                        </h1>
                        {username ? (
                            <p className="text-sm font-medium text-blue-600 dark:text-blue-400">@{username}</p>
                        ) : null}
                        {bio ? <p className="mt-1 text-sm break-words whitespace-pre-line">{bio}</p> : null}
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            {profileLocation ? (
                                <span className="flex items-center gap-1">
                                    <MapPin className="h-3.5 w-3.5" />
                                    {profileLocation}
                                </span>
                            ) : null}
                            {memberSince ? (
                                <span className="flex items-center gap-1">
                                    <BadgeCheck className="h-3.5 w-3.5" />
                                    Member since {formatDate(memberSince)}
                                </span>
                            ) : null}
                            {profileEmail ? <span className="break-all">{profileEmail}</span> : null}
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
                        <Button asChild className="h-11 px-5 sm:h-9">
                            <Link href="/sell">Sell a product</Link>
                        </Button>
                        <Button asChild variant="outline" className="h-11 px-5 sm:h-9">
                            <Link href="/settings">Edit profile</Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* summary cards — sob value API data theke */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
                <StatCard
                    icon={<Package className="h-5 w-5" />}
                    label="My listings"
                    value={String(totalProducts)}
                    hint={`${activeListings} available · ${outOfStockListings} stock out`}
                />
                <StatCard
                    icon={<ShoppingBag className="h-5 w-5" />}
                    label="My orders"
                    value={String(totalOrders)}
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
                    value={<Price amount={grossSales} />}
                    hint={`${soldCount} item${soldCount === 1 ? "" : "s"} sold`}
                />
                <StatCard
                    icon={<Wallet className="h-5 w-5" />}
                    label="Your earnings"
                    value={<Price amount={sellerEarnings} />}
                    hint={<>After 10% commission (<Price amount={commission} />)</>}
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
                        <ErrorState message={dashboardRes.error || "Could not load your orders."} showLogin={needsLogin} />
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
                        <div className="rounded-lg bg-muted/60 p-3 sm:p-4">
                            <p className="text-xs font-medium text-muted-foreground">Gross sales</p>
                            <p className="mt-1 text-lg font-semibold break-words sm:text-xl"><Price amount={grossSales} /></p>
                        </div>
                        <div className="rounded-lg bg-muted/60 p-3 sm:p-4">
                            <p className="text-xs font-medium text-muted-foreground">Platform commission (10%)</p>
                            <p className="mt-1 text-lg font-semibold break-words sm:text-xl">−<Price amount={commission} /></p>
                        </div>
                        <div className="rounded-lg bg-primary/10 p-3 sm:p-4">
                            <p className="text-xs font-medium text-muted-foreground">You receive</p>
                            <p className="mt-1 text-lg font-semibold break-words text-primary sm:text-xl"><Price amount={sellerEarnings} /></p>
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

        </div>
    );
}
