import Link from "next/link";
import {
    AlertTriangle,
    BadgeCheck,
    MapPin,
    Package,
    Phone,
    ShoppingBag,
    Store,
    TrendingUp,
    Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { EmptyState, ErrorState, StatusBadge } from "@/components/orders/order-ui";
import { OrderProgressMini } from "@/components/orders/order-timeline";
import { sellerService } from "@/service/seller.service";
import { formatDate } from "@/types/order.type";
import {
    normalizeSellerDashboard,
    isVerifiedSeller,
    normalizeSellerProfile,
} from "@/types/seller.type";
import KycCard from "./KycCard";
import PayoutRequestForm from "./PayoutRequestForm";
import SellerProfileForm from "./SellerProfileForm";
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
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-9 sm:w-9">
                    {icon}
                </div>
                <p className="mt-2 text-sm font-medium text-muted-foreground">{label}</p>
                <p className="text-lg font-semibold tracking-tight break-words sm:text-2xl">{value}</p>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </CardContent>
        </Card>
    );
}

function SectionTable({
    head,
    children,
    empty,
}: {
    head: string[];
    children: React.ReactNode;
    empty: React.ReactNode;
}) {
    return (
        <div className="-mx-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0">
            <Table className="min-w-[480px] sm:min-w-[560px]">
                <TableHeader>
                    <TableRow>
                        {head.map((label) => (
                            <TableHead key={label}>{label}</TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>{children}</TableBody>
            </Table>
            {empty}
        </div>
    );
}

export default async function SellerDashboard() {
    const dashboardRes = await sellerService.getDashboard();
    const dashboard = dashboardRes.error ? null : normalizeSellerDashboard(dashboardRes.data);
    let profile = dashboard?.profile ?? null;

    // Dashboard endpoint profile na dile / error dile getMe diye confirm
    // kori asolei seller profile ache kina — na thakle setup form.
    if (!profile) {
        const meRes = await sellerService.getMe();
        profile = meRes.error ? null : normalizeSellerProfile(meRes.data);
        if (!profile) {
            if (meRes.error && meRes.status !== 404 && dashboardRes.error) {
                return (
                    <div className="px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
                        <Card>
                            <CardContent>
                                <ErrorState
                                    title="Could not load your seller account"
                                    message={meRes.error}
                                    showLogin={meRes.status === 401}
                                />
                            </CardContent>
                        </Card>
                    </div>
                );
            }
            return (
                <div className="mx-auto w-full max-w-[100rem] space-y-4 px-3 py-5 sm:space-y-6 sm:px-5 sm:py-7 lg:px-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl">
                                <Store className="h-6 w-6 text-primary" />
                                Become a Seller — free
                            </CardTitle>
                            <CardDescription>
                                Open your shop on Opperd at no cost. Add your shop and payout
                                details, verify with your NID, and start selling. Trade license
                                is optional.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <SellerProfileForm mode="create" />
                        </CardContent>
                    </Card>
                </div>
            );
        }
    }

    const stats = dashboard?.stats ?? {
        totalProducts: 0,
        activeProducts: 0,
        soldCount: 0,
        totalEarning: 0,
        pendingEarning: 0,
        availableEarning: 0,
        availableBalance: 0,
    };
    const products = dashboard?.products ?? [];
    const soldOrders = dashboard?.soldOrders ?? [];
    const earnings = dashboard?.earnings ?? [];
    const payoutRequests = dashboard?.payoutRequests ?? [];
    const suspended = profile.status === "SUSPENDED";
    const payoutLabel =
        profile.payoutMethod === "BKASH"
            ? `bKash ${profile.bkashNumber ?? ""}`.trim()
            : `Bank ${profile.bankName ?? ""} ${profile.bankAccountNumber ?? ""}`.trim();

    return (
        <div className="space-y-4 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-7 lg:px-8">
            {suspended && (
                <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                        <p className="font-medium">Your seller account is suspended</p>
                        <p className="text-sm">
                            You cannot list new products while suspended. Please contact Opperd
                            support if you think this is a mistake.
                        </p>
                    </div>
                </div>
            )}

            {dashboardRes.error ? (
                <Card>
                    <CardContent>
                        <ErrorState
                            title="Seller stats could not be loaded"
                            message={dashboardRes.error}
                            showLogin={dashboardRes.status === 401}
                        />
                    </CardContent>
                </Card>
            ) : null}

            {/* Shop info */}
            <Card>
                <CardContent>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h1 className="flex flex-wrap items-center gap-2 text-xl font-semibold tracking-tight break-words sm:text-2xl">
                                <Store className="h-6 w-6 shrink-0 text-primary" />
                                {profile.shopName}
                                {isVerifiedSeller(profile) && (
                                    <Badge variant="secondary" className="border-transparent bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                                        <BadgeCheck className="h-3.5 w-3.5" /> Verified Seller
                                    </Badge>
                                )}
                                <StatusBadge status={profile.status} />
                            </h1>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                {profile.phone && (
                                    <span className="flex items-center gap-1">
                                        <Phone className="h-3.5 w-3.5" /> {profile.phone}
                                    </span>
                                )}
                                {(profile.address || profile.city) && (
                                    <span className="flex items-center gap-1 break-words">
                                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                                        {[profile.address, profile.city, profile.country]
                                            .filter(Boolean)
                                            .join(", ")}
                                    </span>
                                )}
                                <span className="flex items-center gap-1">
                                    <Wallet className="h-3.5 w-3.5" /> Payout: {payoutLabel}
                                </span>
                                {profile.createdAt && (
                                    <span>Seller since {formatDate(profile.createdAt)}</span>
                                )}
                            </div>
                        </div>
                        {!suspended && (
                            <Button asChild className="h-11 w-full px-5 sm:h-9 sm:w-auto">
                                <Link href="/sell">Sell a product</Link>
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Stat cards */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard
                    icon={<Package className="h-5 w-5" />}
                    label="Products"
                    value={String(stats.totalProducts)}
                    hint={`${stats.activeProducts} active`}
                />
                <StatCard
                    icon={<ShoppingBag className="h-5 w-5" />}
                    label="Sold"
                    value={String(stats.soldCount)}
                    hint="Items sold"
                />
                <StatCard
                    icon={<TrendingUp className="h-5 w-5" />}
                    label="Total Earning"
                    value={<Price amount={stats.totalEarning} />}
                    hint={<><Price amount={stats.pendingEarning} /> pending</>}
                />
                <StatCard
                    icon={<Wallet className="h-5 w-5" />}
                    label="Available Balance"
                    value={<Price amount={stats.availableBalance} />}
                    hint={<><Price amount={stats.availableEarning} /> available earning</>}
                />
            </div>

            <KycCard profile={profile} />

            {/* My products */}
            <Card>
                <CardHeader>
                    <CardTitle>My Products</CardTitle>
                </CardHeader>
                <CardContent>
                    {products.length === 0 ? (
                        <EmptyState
                            title="No products yet"
                            message="List your first product and it will appear here."
                            actionHref={suspended ? undefined : "/sell"}
                            actionLabel={suspended ? undefined : "Sell a product"}
                        />
                    ) : (
                        <SectionTable head={["Product", "Price", "Status", "Listed"]} empty={null}>
                            {products.map((product) => (
                                <TableRow key={product.id}>
                                    <TableCell className="font-medium break-words">
                                        {product.id ? (
                                            <Link href={`/products/${product.id}`} className="hover:text-primary hover:underline">
                                                {product.title}
                                            </Link>
                                        ) : (
                                            product.title
                                        )}
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap"><Price amount={product.price} /></TableCell>
                                    <TableCell><StatusBadge status={product.status} /></TableCell>
                                    <TableCell className="whitespace-nowrap">{formatDate(product.createdAt)}</TableCell>
                                </TableRow>
                            ))}
                        </SectionTable>
                    )}
                </CardContent>
            </Card>

            {/* Sold orders */}
            <Card>
                <CardHeader>
                    <CardTitle>Sold Orders</CardTitle>
                </CardHeader>
                <CardContent>
                    {soldOrders.length === 0 ? (
                        <EmptyState title="No sold orders yet" message="When a buyer orders your product, it will appear here." />
                    ) : (
                        <SectionTable head={["Product", "Buyer", "Amount", "Status", "Date"]} empty={null}>
                            {soldOrders.map((order) => (
                                <TableRow key={order.id}>
                                    <TableCell className="font-medium break-words">{order.title}</TableCell>
                                    <TableCell className="break-words">{order.buyerName || "—"}</TableCell>
                                    <TableCell className="whitespace-nowrap"><Price amount={order.total} /></TableCell>
                                    <TableCell>
                                        <div className="flex flex-col items-start gap-1.5">
                                            <StatusBadge status={order.status} />
                                            <OrderProgressMini order={order} />
                                            <Link
                                                href={`/orders/${order.id}`}
                                                className="text-xs font-medium text-primary hover:underline">
                                                Track order
                                            </Link>
                                        </div>
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap">{formatDate(order.createdAt)}</TableCell>
                                </TableRow>
                            ))}
                        </SectionTable>
                    )}
                </CardContent>
            </Card>

            {/* Earnings + payout */}
            <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Earnings</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {earnings.length === 0 ? (
                            <EmptyState title="No earnings yet" message="Earnings from sold orders will appear here." />
                        ) : (
                            <SectionTable head={["From", "Amount", "Status", "Date"]} empty={null}>
                                {earnings.map((earning) => (
                                    <TableRow key={earning.id}>
                                        <TableCell className="font-medium break-words">{earning.title}</TableCell>
                                        <TableCell className="whitespace-nowrap"><Price amount={earning.amount} /></TableCell>
                                        <TableCell><StatusBadge status={earning.status} /></TableCell>
                                        <TableCell className="whitespace-nowrap">{formatDate(earning.createdAt)}</TableCell>
                                    </TableRow>
                                ))}
                            </SectionTable>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Payout</CardTitle>
                        <CardDescription>
                            Request payout to your {profile.payoutMethod === "BKASH" ? "bKash" : "bank"} account.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-5">
                        <PayoutRequestForm availableBalance={stats.availableBalance} />
                        {payoutRequests.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No payout requests yet.</p>
                        ) : (
                            <SectionTable head={["Amount", "Status", "Requested"]} empty={null}>
                                {payoutRequests.map((payout) => (
                                    <TableRow key={payout.id}>
                                        <TableCell className="font-medium whitespace-nowrap"><Price amount={payout.amount} /></TableCell>
                                        <TableCell><StatusBadge status={payout.status} /></TableCell>
                                        <TableCell className="whitespace-nowrap">{formatDate(payout.createdAt)}</TableCell>
                                    </TableRow>
                                ))}
                            </SectionTable>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Edit shop / payout */}
            <Card>
                <CardHeader>
                    <CardTitle>Shop &amp; Payout Settings</CardTitle>
                    <CardDescription>
                        Update your shop, payout and verification documents.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <SellerProfileForm mode="edit" profile={profile} />
                </CardContent>
            </Card>
        </div>
    );
}
