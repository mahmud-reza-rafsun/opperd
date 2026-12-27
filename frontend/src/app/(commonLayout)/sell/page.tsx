import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Roles } from '@/constants/role';
import { categoryService } from '@/service/category.service';
import { sellerService } from '@/service/seller.service';
import { userService } from '@/service/user.service';
import type { CategoryItem } from '@/types/category.type';
import { normalizeSellerProfile } from '@/types/seller.type';
import SellForm from './SellForm';

export const metadata: Metadata = {
    title: 'Sell a Product',
    description:
        'List your new or second-hand product for sale on Opperd, the Bangladeshi marketplace. Add photos, a title, category, condition, price, description and location.',
    alternates: { canonical: '/sell' },
};

export default async function Page() {
    // Sell gate: admin ager motoi form pabe. Customer-er active seller
    // profile na thakle (ba suspended hole) form-er bodle seller
    // account kholar card dekhabe.
    const meRes = await userService.getMe();
    const role = meRes.data?.role;
    const isAdmin = role === Roles.superAdmin || role === Roles.cxAdmin;

    if (!isAdmin) {
        const sellerRes = await sellerService.getMe();
        const profile = sellerRes.error ? null : normalizeSellerProfile(sellerRes.data);

        if (!profile || profile.status === 'SUSPENDED') {
            const suspended = profile?.status === 'SUSPENDED';
            return (
                <main className="min-h-screen bg-background">
                    <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-12">
                        <Card className="mx-auto w-full max-w-2xl">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight break-words sm:text-2xl">
                                    {suspended ? (
                                        <AlertTriangle className="h-6 w-6 shrink-0 text-destructive" />
                                    ) : (
                                        <Store className="h-6 w-6 shrink-0 text-primary" />
                                    )}
                                    {suspended
                                        ? 'Your seller account is suspended'
                                        : 'Create your free seller account'}
                                </CardTitle>
                                <CardDescription>
                                    {suspended
                                        ? 'You cannot list new products while your seller account is suspended. Please contact Opperd support if you think this is a mistake.'
                                        : 'You need a seller account to list products on Opperd. It is completely free — add your shop and payout details, verify with your NID, and start selling.'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-3">
                                {sellerRes.error && !suspended && (
                                    <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm break-words text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                        We could not check your seller account ({sellerRes.error}).
                                        Please open your seller dashboard and try again.
                                    </p>
                                )}
                                <Button asChild className="h-11 w-full font-medium sm:w-auto sm:px-8">
                                    <Link href="/dashboard/seller">
                                        {suspended
                                            ? 'Go to Seller Dashboard'
                                            : 'Create your free seller account'}
                                    </Link>
                                </Button>
                                {!suspended && (
                                    <p className="text-sm text-muted-foreground">
                                        New to Opperd?{' '}
                                        <Link
                                            href="/join?tab=seller&redirect=/dashboard/seller"
                                            className="font-medium text-primary hover:underline">
                                            Sign up as a seller
                                        </Link>
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </main>
            );
        }
    }

    const response = await categoryService.getAllCategories();
    const raw = response?.data;
    const categories: CategoryItem[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];

    return (
        <main className="min-h-screen bg-background">
            <div className="container mx-auto px-4 py-6 sm:px-6 sm:py-12">
                <Card className="mx-auto w-full max-w-2xl">
                    <CardHeader>
                        <CardTitle className="text-xl font-semibold tracking-tight break-words sm:text-2xl">
                            Sell a Product
                        </CardTitle>
                        <CardDescription>
                            Add photos and details below to list your product on Opperd.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <SellForm
                            categories={categories}
                            categoriesError={
                                categories.length === 0
                                    ? response?.error || 'No categories available'
                                    : null
                            }
                        />
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
