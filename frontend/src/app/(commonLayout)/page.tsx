import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Search, ShieldCheck, Tag } from "lucide-react";
import HeroBanner from "@/components/Layout/Banner/HeroBanner";
import BannerHero from "@/components/Layout/BannerHero/BannerHero";
import Category from "@/components/Layout/Category/Category";
import Products from "@/components/Layout/Products/Products";
import SuggestedProducts from "@/components/Layout/Products/SuggestedProducts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { productService } from "@/service/product.service";
import T from "@/components/i18n/T";

export const metadata: Metadata = {
    title: { absolute: "Opperd — Buy and Sell Marketplace in Bangladesh" },
    description:
        "Opperd is a Bangladeshi marketplace to buy and sell new and second-hand products. Browse electronics, fashion, furniture and more, or sell your own items easily.",
    alternates: { canonical: "/" },
};

async function LatestProducts() {
    const response = await productService.getAllProducts();
    const products = response.data || [];

    return <Products products={products} withDemo refetchWithLocation />;
}

function ProductsSkeleton() {
    return (
        <div className="container mx-auto grid grid-cols-1 gap-3 px-4 py-6 sm:grid-cols-3 sm:gap-4 sm:px-6 sm:py-8 lg:grid-cols-4 lg:gap-6 lg:px-8">
            {[1, 2, 3, 4].map((item) => (
                <div key={item} className="space-y-3 rounded-xl border border-border/40 p-4">
                    <Skeleton className="aspect-[4/3] w-full rounded-xl" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-11 w-full" />
                    <div className="grid grid-cols-2 gap-2">
                        <Skeleton className="h-11 w-full" />
                        <Skeleton className="h-11 w-full" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function Home() {
    return (
        <main className="min-w-0 overflow-x-clip">
            <HeroBanner />
            <Category />

            <SuggestedProducts />

            <section className="container mx-auto px-4 pt-4 sm:px-5 lg:px-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="min-w-0 text-xl font-semibold break-words lg:text-2xl"><T k="latestListings" /></h2>
                    <Button asChild variant="outline" className="min-h-10 shrink-0">
                        <Link href="/products"><T k="viewAll" /></Link>
                    </Button>
                </div>
            </section>
            <Suspense fallback={<ProductsSkeleton />}>
                <LatestProducts />
            </Suspense>

            <section className="container mx-auto px-4 py-8 sm:px-5 sm:py-10 lg:px-0">
                <h2 className="mb-6 text-center text-xl font-semibold lg:text-2xl"><T k="howItWorks" /></h2>
                <div className="grid gap-4 sm:grid-cols-3 lg:gap-6">
                    <Card className="min-w-0">
                        <CardHeader>
                            <Search className="h-8 w-8 text-primary" aria-hidden="true" />
                            <CardTitle><T k="findDeal" /></CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm break-words text-muted-foreground">
                            Search and browse second-hand products by category, condition and price.
                        </CardContent>
                    </Card>
                    <Card className="min-w-0">
                        <CardHeader>
                            <Tag className="h-8 w-8 text-primary" aria-hidden="true" />
                            <CardTitle><T k="sellUnused" /></CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm break-words text-muted-foreground">
                            Post your unused items in minutes and reach buyers looking for a fair price.
                        </CardContent>
                    </Card>
                    <Card className="min-w-0">
                        <CardHeader>
                            <ShieldCheck className="h-8 w-8 text-primary" aria-hidden="true" />
                            <CardTitle><T k="buyConfidence" /></CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm break-words text-muted-foreground">
                            Check product condition and seller details before you order, and track your order after checkout.
                        </CardContent>
                    </Card>
                </div>
                <div className="mt-8 text-center">
                    <Button asChild size="lg" className="min-h-11 max-w-full whitespace-normal">
                        <Link href="/sell"><T k="sellProduct" /></Link>
                    </Button>
                </div>
            </section>

            <BannerHero />
        </main>
    );
}
