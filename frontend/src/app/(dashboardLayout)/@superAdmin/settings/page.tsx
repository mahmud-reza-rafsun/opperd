import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import AdminThemeSelect from "@/components/festival-theme/AdminThemeSelect";
import AdminCouponManager from "@/components/coupon/AdminCouponManager";
import AdminSiteSettings from "@/components/settings/AdminSiteSettings";
import AccountSettings from "@/components/settings/AccountSettings";
import { ErrorState } from "@/components/orders/order-ui";
import { userService } from "@/service/user.service";

export const metadata: Metadata = {
    title: "Admin — Settings",
    description: "Opperd admin settings: festival theme, coupons and account.",
};

export default async function Page() {
    const me = await userService.getMe();
    const user = me?.data;

    return (
        <main className="mx-auto w-full max-w-[100rem] px-3 py-6 sm:px-5 sm:py-8 lg:px-6">
            <h1 className="mb-1 text-xl font-semibold tracking-tight sm:text-2xl">Settings</h1>
            <p className="mb-4 text-sm text-muted-foreground sm:mb-6">
                Marketplace appearance, coupons and your admin account.
            </p>

            <div className="grid gap-4 sm:gap-6">
                {user?.role === "SUPER_ADMIN" ? (
                    <>
                        {/* Festival theme — site-wide banner/popup/accent */}
                        <AdminThemeSelect />

                        {/* Coupons — checkout discount code manage */}
                        <AdminCouponManager />

                        {/* Site settings — name, contact, commission, delivery charge */}
                        <AdminSiteSettings />
                    </>
                ) : (
                    <Card>
                        <CardHeader>
                            <CardTitle>Site settings</CardTitle>
                            <CardDescription>
                                Festival theme, coupons and site settings can
                                only be changed by a Super Admin. Your CX Admin
                                account can manage products, orders, users and
                                sellers.
                            </CardDescription>
                        </CardHeader>
                    </Card>
                )}

                {/* Nijer account settings — customer der motoi profile/password */}
                <AccountSettings />

                {/* Account */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-9 sm:w-9">
                                <ShieldCheck className="h-5 w-5" />
                            </span>
                            Admin account
                        </CardTitle>
                        <CardDescription>The account you are signed in with.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-3 text-sm">
                        {!user ? (
                            <ErrorState
                                title="Admin account could not be loaded"
                                message={me?.error || "Please try again."}
                            />
                        ) : null}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-muted-foreground">Name</span>
                            <span className="font-medium break-words">{user?.name || "—"}</span>
                        </div>
                        <Separator />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-muted-foreground">Email</span>
                            <span className="font-medium break-all">{user?.email || "—"}</span>
                        </div>
                        <Separator />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-muted-foreground">Role</span>
                            <Badge variant="secondary">{user?.role || "—"}</Badge>
                        </div>
                    </CardContent>
                </Card>

                {/* Storefront */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-9 sm:w-9">
                                <Store className="h-5 w-5" />
                            </span>
                            Storefront
                        </CardTitle>
                        <CardDescription>
                            Products, orders and users are managed from their own sections.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        <Button asChild variant="outline" className="h-10 px-4 sm:h-9">
                            <Link href="/manage-products">Manage products</Link>
                        </Button>
                        <Button asChild variant="outline" className="h-10 px-4 sm:h-9">
                            <Link href="/manage-orders">Manage orders</Link>
                        </Button>
                        <Button asChild variant="outline" className="h-10 px-4 sm:h-9">
                            <Link href="/users">Users</Link>
                        </Button>
                        <Button asChild variant="outline" className="h-10 px-4 sm:h-9">
                            <Link href="/sellers">Sellers</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
