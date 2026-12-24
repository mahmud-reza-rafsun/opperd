"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, Heart, Share2, ShieldCheck, Truck, MapPin, Tag } from "lucide-react";
import Image from "next/image";
import { ProductDetailsProps } from "@/types/products.type";
import { useCart } from "@/hooks/useCart";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function ProductDetails({ productDetails }: ProductDetailsProps) {
    const addItem = useCart((state) => state.addItem);
    const router = useRouter();
    if (!productDetails || !productDetails.data) {
        return (
            <div className="container mx-auto px-4 py-16 text-center break-words">
                <h2 className="text-xl font-semibold">Product not found</h2>
            </div>
        );
    }

    const product = productDetails.data;

    const sellerInitials = product.seller?.name
        ? product.seller.name.split(" ").map((n) => n[0]).join("").toUpperCase()
        : "RA";

    return (
        <div className="container mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">

                <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
                    <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border/60">
                        <div className="absolute top-3 left-3 z-10 flex max-w-[calc(100%-7.5rem)] flex-wrap gap-2 sm:top-4 sm:left-4">
                            <Badge className="max-w-full truncate rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700">
                                {product.listingType}
                            </Badge>
                            <Badge variant="secondary" className="max-w-full truncate rounded-full px-3 py-1 text-xs font-semibold">
                                {product.productCondition}
                            </Badge>
                        </div>

                        <div className="absolute top-3 right-3 z-10 flex shrink-0 gap-2 sm:top-4 sm:right-4">
                            <button type="button" aria-label="Share product" className="flex size-11 items-center justify-center rounded-full border border-border/50 bg-background/80 backdrop-blur-md transition hover:bg-background">
                                <Share2 className="h-4 w-4 text-foreground" />
                            </button>
                            <button type="button" aria-label="Add to wishlist" className="flex size-11 items-center justify-center rounded-full border border-border/50 bg-background/80 backdrop-blur-md transition hover:bg-background">
                                <Heart className="h-4 w-4 text-foreground" />
                            </button>
                        </div>

                        <Image
                            src={product.images}
                            alt={product.productTitle}
                            fill
                            priority
                            sizes="(max-width: 1024px) 100vw, 58vw"
                            className="rounded-lg object-contain p-4"
                        />
                    </div>
                </div>

                <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">

                    <div>
                        <div className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 font-semibold mb-1">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Verified Marketplace Listing</span>
                        </div>
                        <h1 className="text-xl font-bold tracking-tight break-words text-foreground sm:text-2xl lg:text-3xl">
                            {product.productTitle}
                        </h1>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex min-w-0 items-center gap-1 break-words">
                                <MapPin className="h-3.5 w-3.5 shrink-0" /> {product.location}
                            </span>
                            <span className="flex items-center gap-1">
                                <Truck className="h-3.5 w-3.5 shrink-0" /> {product.deliveryDays} Days Delivery
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card p-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                                {sellerInitials}
                            </div>
                            <div className="min-w-0">
                                <div className="truncate text-sm font-semibold">
                                    {product.seller?.name}
                                </div>
                                <div className="truncate text-xs text-muted-foreground">
                                    {product.seller?.email}
                                </div>
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            <Button variant="outline" className="h-11 rounded-full border-blue-600 px-4 text-xs text-blue-600 hover:bg-blue-50">
                                Contact
                            </Button>
                            <ChevronRight className="hidden h-4 w-4 text-muted-foreground sm:block" />
                        </div>
                    </div>

                    <hr className="border-border/60" />

                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-baseline gap-3">
                            <span className="text-2xl font-extrabold break-words text-foreground sm:text-3xl">
                                {product.currency} ${product.price}
                            </span>
                        </div>
                        <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                            Status: {product.status}
                        </div>
                    </div>

                    <hr className="border-border/60" />

                    <div className="flex flex-col gap-3 text-sm">
                        <span className="font-semibold">Description</span>
                        <p className="rounded-xl border border-border/40 bg-muted/40 p-3.5 text-sm leading-relaxed break-words whitespace-pre-line text-muted-foreground">
                            {product.description}
                        </p>
                    </div>

                    {product.tags && product.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1">
                            {product.tags.map((tag, index) => (
                                <span key={index} className="inline-flex max-w-full items-center gap-1 rounded-md bg-secondary px-2.5 py-1 text-xs break-all text-secondary-foreground">
                                    <Tag className="h-3 w-3 shrink-0" /> {tag}
                                </span>
                            ))}
                        </div>
                    )}

                    <div className="flex flex-col gap-3 mt-4">
                        <Button
                            onClick={() => {
                                addItem({ id: product.id, name: product.productTitle, price: Number(product.price) || 0, image: product.images });
                                router.push("/checkout");
                            }}
                            className="min-h-12 w-full rounded-full bg-blue-600 py-6 text-base font-semibold whitespace-normal text-white shadow-sm hover:bg-blue-700">
                            Buy Now
                        </Button>
                        <div className="grid grid-cols-2 gap-3">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    addItem({ id: product.id, name: product.productTitle, price: Number(product.price) || 0, image: product.images });
                                    toast.success("Added to cart");
                                }}
                                className="min-h-11 w-full rounded-full border-blue-600 px-2 py-5 font-semibold whitespace-normal text-blue-600 hover:bg-blue-50">
                                Add to Cart
                            </Button>
                            <Button variant="outline" className="min-h-11 w-full rounded-full border-blue-600 px-2 py-5 font-semibold whitespace-normal text-blue-600 hover:bg-blue-50">
                                Wishlist
                            </Button>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
