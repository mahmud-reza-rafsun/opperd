import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, LayoutDashboard, MapPin, Settings } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState, ErrorState, StatusBadge } from "@/components/orders/order-ui";
import { accountService } from "@/service/account.service";
import { dashboardService } from "@/service/dashboard.service";
import { sellerService } from "@/service/seller.service";
import { userService } from "@/service/user.service";
import {
    asList,
    formatDate,
    normalizeProduct,
    pickString,
    unwrap,
} from "@/types/order.type";
import MyProducts from "../../(dashboardLayout)/_components/Customer/MyProducts/MyProducts";

export const metadata: Metadata = {
    title: "My profile — Opperd",
    description: "Your Opperd profile, listings and account shortcuts.",
};

// Nijer profile page — mobile bottom nav-er Profile icon ekhane ashe,
// dashboard-e noy. Dashboard/Settings top menu theke alada jay.
export default async function ProfilePage() {
    const [meRes, settingsRes, dashboardRes, sellerRes] = await Promise.all([
        userService.getMe(),
        accountService.getSettings(),
        dashboardService.getCustomerDashboard(),
        sellerService.getMe(),
    ]);

    const profile = unwrap(meRes.data) ?? null;
    const account = settingsRes.data;
    const dashboard = unwrap(dashboardRes.data) ?? {};
    const sellerPayload = unwrap(sellerRes.data) ?? null;
    const seller = sellerPayload?.profile ?? sellerPayload;

    const name = pickString(account?.name, profile?.name);
    const email = pickString(account?.email, profile?.email);
    const image = pickString(account?.image, profile?.image, profile?.avatarUrl);
    const role = pickString(account?.role, profile?.role, "CUSTOMER");
    const username = pickString(account?.username, profile?.username);
    const bio = pickString(account?.bio, profile?.bio);
    const memberSince = pickString(account?.createdAt, profile?.createdAt);
    const location = [pickString(account?.city), pickString(account?.countryName)]
        .filter(Boolean)
        .join(", ");
    const products = asList(dashboard, ["products", "myProducts", "listings", "myListings"]).map(
        normalizeProduct,
    );
    const soldCount = products.filter((product) => product.status === "SOLD").length;
    const isVerifiedSeller = seller?.kycStatus === "VERIFIED";

    if (!profile && !account) {
        return (
            <main className="mx-auto w-full max-w-3xl px-3 py-6 sm:px-6">
                <Card>
                    <CardContent>
                        <ErrorState
                            title="Could not load your profile"
                            message={meRes.error || settingsRes.error || "Please try again."}
                            showLogin={settingsRes.status === 401}
                        />
                    </CardContent>
                </Card>
            </main>
        );
    }

    return (
        <main className="mx-auto w-full max-w-3xl space-y-4 px-3 py-5 sm:px-6 sm:py-7">
            <Card>
                <CardContent>
                    <div className="flex items-center gap-4 sm:gap-6">
                        <span className="shrink-0 rounded-full bg-gradient-to-tr from-blue-700 via-blue-500 to-sky-300 p-[3px]">
                            <Avatar className="h-20 w-20 ring-4 ring-background sm:h-24 sm:w-24">
                                {image ? <AvatarImage src={image} alt={name || "Profile"} /> : null}
                                <AvatarFallback className="bg-blue-50 text-2xl font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                    {(name || email || "?").charAt(0).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                        </span>
                        <dl className="grid min-w-0 flex-1 grid-cols-3 gap-2 text-center">
                            {[
                                { label: "Products", value: String(products.length) },
                                { label: "Sold", value: String(soldCount) },
                                {
                                    label: "Seller",
                                    value: seller ? (isVerifiedSeller ? "Verified" : "Active") : "—",
                                },
                            ].map((stat) => (
                                <div key={stat.label} className="min-w-0">
                                    <dd className="truncate text-base font-bold sm:text-xl">{stat.value}</dd>
                                    <dt className="truncate text-[11px] text-muted-foreground sm:text-xs">
                                        {stat.label}
                                    </dt>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <div className="mt-4 min-w-0">
                        <h1 className="flex flex-wrap items-center gap-2 text-lg font-bold break-words sm:text-xl">
                            {name || "My profile"}
                            <StatusBadge status={role} />
                            {isVerifiedSeller ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/10 px-2 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                                    <BadgeCheck className="h-3.5 w-3.5" />
                                    Verified Seller
                                </span>
                            ) : null}
                        </h1>
                        {username ? (
                            <p className="text-sm font-medium text-blue-600 dark:text-blue-400">@{username}</p>
                        ) : null}
                        {seller?.shopName ? (
                            <p className="text-sm text-muted-foreground">{seller.shopName}</p>
                        ) : null}
                        {bio ? <p className="mt-1 text-sm break-words whitespace-pre-line">{bio}</p> : null}
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            {location ? (
                                <span className="flex items-center gap-1">
                                    <MapPin className="h-3.5 w-3.5" />
                                    {location}
                                </span>
                            ) : null}
                            {memberSince ? <span>Member since {formatDate(memberSince)}</span> : null}
                            {email ? <span className="break-all">{email}</span> : null}
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2">
                        <Button asChild className="h-11 px-2 sm:h-9">
                            <Link href="/settings">Edit profile</Link>
                        </Button>
                        <Button asChild variant="outline" className="h-11 px-2 sm:h-9">
                            <Link href="/dashboard">
                                <LayoutDashboard className="h-4 w-4" />
                                Dashboard
                            </Link>
                        </Button>
                        <Button asChild variant="outline" className="h-11 px-2 sm:h-9">
                            <Link href="/settings">
                                <Settings className="h-4 w-4" />
                                Settings
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardContent>
                    <h2 className="mb-3 text-base font-bold">My products</h2>
                    {products.length === 0 ? (
                        <EmptyState
                            title="No products posted yet"
                            message="Post a product and Opperd will sell it for you."
                            actionHref="/sell"
                            actionLabel="Sell a product"
                        />
                    ) : (
                        <MyProducts products={products} />
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
