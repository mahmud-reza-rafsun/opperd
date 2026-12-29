"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ChevronLeft,
    ChevronRight,
    Heart,
    MapPin,
    Share2,
    ShieldCheck,
    Tag,
    Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/useCart";
import { conditionLabel, formatPrice, parseProductImages } from "@/lib/product-images";
import type { ProductDetailsProps, ProductItem } from "@/types/products.type";
import { useProductReactions } from "@/hooks/useProductReactions";
import { useUser } from "@/hooks/useUser";
import { isDemoId, recordProductView, syncMyLikes, toggleLikeApi } from "@/lib/product-likes";
import ProductCard from "./ProductCard";
import ProductReviewsComments from "./ProductReviewsComments";
import { formatCount } from "@/lib/format-count";
import { Star } from "lucide-react";
import { useCurrencyVersion } from '@/lib/currency';

export default function ProductDetails({ productDetails }: ProductDetailsProps) {
    useCurrencyVersion(); // location currency bodlale price update
    const addItem = useCart((state) => state.addItem);
    const router = useRouter();
    const [selected, setSelected] = useState(0);
    const { user, loading: userLoading } = useUser();
    const [likeCount, setLikeCount] = useState(0);
    const [similar, setSimilar] = useState<ProductItem[]>([]);

    const product = productDetails?.data;
    const wishlisted = useProductReactions((state) =>
        product ? state.likedIds.includes(product.id) : false,
    );
    const toggleLikeStore = useProductReactions((state) => state.toggleLike);

    // Click/view count + nijer like sync + similar suggestion
    useEffect(() => {
        if (!product) return;
        setLikeCount(product.likeCount ?? 0);
        recordProductView(product.id);
        if (isDemoId(product.id)) return;
        const query = new URLSearchParams({ limit: "4", excludeId: product.id });
        if (product.categoryId || product.category?.id) {
            query.set("categoryId", product.categoryId || product.category!.id);
        }
        fetch(`/api/products/recommended?${query.toString()}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((result) => {
                const items = Array.isArray(result?.data) ? result.data : [];
                setSimilar(items);
            })
            .catch(() => undefined);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [product?.id]);

    useEffect(() => {
        if (user) void syncMyLikes();
    }, [user]);

    if (!product) {
        return (
            <div className="container mx-auto px-4 py-16 text-center break-words">
                <h2 className="text-xl font-semibold">Product not found</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                    This product may have been sold or removed.
                </p>
                <Button asChild className="mt-6 h-11 bg-blue-600 px-6 text-white hover:bg-blue-700">
                    <Link href="/products">Browse products</Link>
                </Button>
            </div>
        );
    }

    const images = parseProductImages(product.images, product.thumbnail);
    const gallery = images.length > 0 ? images : ["/logo.png"];
    const activeIndex = Math.min(selected, gallery.length - 1);
    const sellerName = product.seller?.name || "Opperd seller";
    const sellerInitials = sellerName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
    const price = Number(product.price) || 0;
    // ACTIVE chara onno status (sold/removed/stock out) hole kena jabe na
    const stockOut =
        product.status === "OUT_OF_STOCK" ||
        (product.quantity !== undefined && product.quantity <= 0);
    const unavailable =
        stockOut || Boolean(product.status && product.status !== "ACTIVE");

    // Optimistic instant add; fail hole rollback + toast
    const addToCart = (): boolean => {
        const snapshot = useCart.getState().items;
        try {
            addItem({
                id: product.id,
                name: product.productTitle,
                price,
                currency: product.currency || "EUR",
                image: gallery[0],
            });
            return true;
        } catch {
            useCart.setState({ items: snapshot });
            toast.error("Could not add to cart. Please try again.");
            return false;
        }
    };

    const handleShare = async () => {
        const url = window.location.href;
        try {
            if (navigator.share) {
                await navigator.share({ title: product.productTitle, url });
            } else {
                await navigator.clipboard.writeText(url);
                toast.success("Product link copied");
            }
        } catch (error) {
            // user share cancel korle kichu dekhai na, onno fail hole janai
            if (!(error instanceof DOMException && error.name === "AbortError")) {
                toast.error("Could not share this product. Copy the link from your browser instead.");
            }
        }
    };

    const handleLike = async () => {
        if (isDemoId(product.id)) {
            toggleLikeStore(product.id);
            setLikeCount((count) => Math.max(0, count + (wishlisted ? -1 : 1)));
            return;
        }
        if (!userLoading && !user) {
            router.push(`/login?redirect=${encodeURIComponent(`/products/${product.id}`)}`);
            return;
        }
        const wasLiked = wishlisted;
        toggleLikeStore(product.id);
        setLikeCount((count) => Math.max(0, count + (wasLiked ? -1 : 1)));
        const result = await toggleLikeApi(product.id);
        if (result) {
            setLikeCount(result.likeCount);
        } else {
            toggleLikeStore(product.id);
            setLikeCount((count) => Math.max(0, count + (wasLiked ? 1 : -1)));
            toast.error("Could not update like. Please try again.");
        }
    };

    return (
        <div className="container mx-auto max-w-[100rem] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <Link
                href="/products"
                className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Back to products
            </Link>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
                <div className="flex min-w-0 flex-col gap-3 lg:col-span-7">
                    <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border/40 bg-muted/40">
                        <div className="absolute top-3 left-3 z-10 flex max-w-[calc(100%-7.5rem)] flex-wrap gap-2 sm:top-4 sm:left-4">
                            {product.category?.name && (
                                <Badge
                                    asChild={Boolean(product.category?.id)}
                                    className="max-w-full truncate rounded-full bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700"
                                >
                                    {product.category?.id ? (
                                        <Link href={`/product-category/${product.category.id}`}>
                                            {product.category.name}
                                        </Link>
                                    ) : (
                                        product.category.name
                                    )}
                                </Badge>
                            )}
                            <Badge
                                variant="secondary"
                                className="max-w-full truncate rounded-full px-3 py-1 text-xs font-medium"
                            >
                                {conditionLabel(product.productCondition)}
                            </Badge>
                        </div>

                        <div className="absolute top-3 right-3 z-10 flex shrink-0 gap-2 sm:top-4 sm:right-4">
                            <button
                                type="button"
                                aria-label="Share product"
                                onClick={handleShare}
                                className="flex size-11 items-center justify-center rounded-full border border-border/40 bg-background/80 backdrop-blur-md transition hover:bg-background"
                            >
                                <Share2 className="h-4 w-4 text-foreground" />
                            </button>
                            <button
                                type="button"
                                aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
                                aria-pressed={wishlisted}
                                onClick={() => void handleLike()}
                                className="flex size-11 items-center justify-center rounded-full border border-border/40 bg-background/80 backdrop-blur-md transition hover:bg-background"
                            >
                                <Heart
                                    className={`h-4 w-4 ${wishlisted ? "fill-blue-600 text-blue-600 dark:fill-blue-400 dark:text-blue-400" : "text-foreground"}`}
                                />
                            </button>
                        </div>

                        <Image
                            key={gallery[activeIndex]}
                            src={gallery[activeIndex]}
                            alt={product.productTitle}
                            fill
                            priority
                            sizes="(max-width: 1024px) 100vw, 58vw"
                            className="object-contain p-4"
                        />

                        {gallery.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    aria-label="Previous image"
                                    onClick={() =>
                                        setSelected((activeIndex - 1 + gallery.length) % gallery.length)
                                    }
                                    className="absolute top-1/2 left-3 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border/40 bg-background/80 backdrop-blur-md transition hover:bg-background"
                                >
                                    <ChevronLeft className="h-5 w-5" />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Next image"
                                    onClick={() => setSelected((activeIndex + 1) % gallery.length)}
                                    className="absolute top-1/2 right-3 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border/40 bg-background/80 backdrop-blur-md transition hover:bg-background"
                                >
                                    <ChevronRight className="h-5 w-5" />
                                </button>
                                <span className="absolute right-3 bottom-3 z-10 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
                                    {activeIndex + 1} / {gallery.length}
                                </span>
                            </>
                        )}
                    </div>

                    {gallery.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto pb-1">
                            {gallery.map((src, index) => (
                                <button
                                    key={`${src}-${index}`}
                                    type="button"
                                    aria-label={`View image ${index + 1}`}
                                    aria-current={index === activeIndex}
                                    onClick={() => setSelected(index)}
                                    className={`relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border bg-muted/40 transition sm:w-24 ${
                                        index === activeIndex
                                            ? "border-blue-600"
                                            : "border-border/40 hover:border-blue-300"
                                    }`}
                                >
                                    <Image
                                        src={src}
                                        alt=""
                                        fill
                                        sizes="96px"
                                        className="object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
                    <div>
                        <div className="mb-1 flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Verified Marketplace Listing</span>
                        </div>
                        <h1 className="text-xl font-semibold tracking-tight break-words text-foreground sm:text-2xl lg:text-3xl">
                            {product.productTitle}
                        </h1>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            {product.location && (
                                <span className="flex min-w-0 items-center gap-1 break-words">
                                    <MapPin className="h-3.5 w-3.5 shrink-0" /> {product.location}
                                </span>
                            )}
                            {product.deliveryDays ? (
                                <span className="flex items-center gap-1">
                                    <Truck className="h-3.5 w-3.5 shrink-0" /> {product.deliveryDays}{" "}
                                    Days Delivery
                                </span>
                            ) : null}
                            <span>Condition: {conditionLabel(product.productCondition)}</span>
                            {(product.ratingCount ?? 0) > 0 && (
                                <span className="flex items-center gap-1 font-medium text-foreground">
                                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                                    {(product.ratingAvg ?? 0).toFixed(1)} (
                                    {formatCount(product.ratingCount ?? 0)} reviews)
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-border/40 bg-card p-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
                                {sellerInitials}
                            </div>
                            <div className="min-w-0">
                                <div className="truncate text-sm font-medium">{sellerName}</div>
                                <div className="truncate text-xs text-muted-foreground">
                                    {product.seller?.email || "Seller on Opperd"}
                                </div>
                            </div>
                        </div>
                        {product.seller?.email && (
                            <Button
                                asChild
                                variant="outline"
                                className="h-11 shrink-0 rounded-full border-blue-600/30 px-4 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"
                            >
                                <a
                                    href={`mailto:${product.seller.email}?subject=${encodeURIComponent(`About: ${product.productTitle}`)}`}
                                >
                                    Contact
                                </a>
                            </Button>
                        )}
                    </div>

                    <hr className="border-border/40" />

                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-3">
                            <span className="min-w-0 text-2xl font-semibold break-words text-foreground sm:text-3xl">
                                {formatPrice(product.price, product.currency)}
                            </span>
                            <button
                                type="button"
                                onClick={() => void handleLike()}
                                aria-pressed={wishlisted}
                                aria-label={wishlisted ? "Unlike this product" : "Like this product"}
                                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2 py-1.5 transition-colors hover:bg-blue-50 dark:hover:bg-blue-950"
                            >
                                <Heart
                                    className={`h-6 w-6 ${wishlisted ? "fill-blue-600 text-blue-600 dark:fill-blue-400 dark:text-blue-400" : "text-foreground"}`}
                                />
                                <span className="text-base font-medium tabular-nums">{formatCount(likeCount)}</span>
                            </button>
                        </div>
                        <div className={`text-xs font-medium ${unavailable ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"}`}>
                            {stockOut
                                ? "Stock out — this product cannot be bought right now."
                                : unavailable
                                  ? "This product is no longer available."
                                  : product.quantity !== undefined
                                    ? `${product.quantity} in stock`
                                    : "Available"}
                        </div>
                    </div>

                    <hr className="border-border/40" />

                    <div className="flex flex-col gap-3 text-sm">
                        <span className="font-medium">Description</span>
                        <p className="rounded-xl border border-border/40 bg-muted/40 p-3.5 text-sm leading-relaxed break-words whitespace-pre-line text-muted-foreground">
                            {product.description || "No description provided."}
                        </p>
                    </div>

                    {product.tags && product.tags.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                            {product.tags.map((tag, index) => (
                                <span
                                    key={index}
                                    className="inline-flex max-w-full items-center gap-1 rounded-md bg-secondary px-2.5 py-1 text-xs break-all text-secondary-foreground"
                                >
                                    <Tag className="h-3 w-3 shrink-0" /> {tag}
                                </span>
                            ))}
                        </div>
                    )}

                    <div className="mt-4 flex flex-col gap-3">
                        <Button
                            disabled={unavailable}
                            onClick={() => {
                                if (addToCart()) router.push("/checkout");
                            }}
                            className="min-h-12 w-full rounded-full bg-brand-gradient py-6 text-base font-medium whitespace-normal text-white shadow-sm hover:opacity-90 disabled:opacity-50"
                        >
                            {stockOut ? "Stock out" : "Buy Now"}
                        </Button>
                        <div className="grid grid-cols-2 gap-3">
                            <Button
                                variant="outline"
                                disabled={unavailable}
                                onClick={() => {
                                    if (!addToCart()) return;
                                    toast.success("Added to cart", {
                                        description: product.productTitle,
                                        action: {
                                            label: "View cart",
                                            onClick: () => router.push("/cart"),
                                        },
                                    });
                                }}
                                className="min-h-11 w-full rounded-full border-blue-600/30 px-2 py-5 font-medium whitespace-normal text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"
                            >
                                Add to Cart
                            </Button>
                            <Button
                                variant="outline"
                                aria-pressed={wishlisted}
                                onClick={() => void handleLike()}
                                className="min-h-11 w-full rounded-full border-blue-600/30 px-2 py-5 font-medium whitespace-normal text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"
                            >
                                {wishlisted ? `Liked · ${likeCount}` : `Like · ${likeCount}`}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {!isDemoId(product.id) && (
                <ProductReviewsComments
                    productId={product.id}
                    sellerId={product.sellerId || product.seller?.id}
                    ratingAvg={product.ratingAvg}
                    ratingCount={product.ratingCount}
                />
            )}

            {similar.length > 0 && (
                <section className="pt-10">
                    <h2 className="text-xl font-semibold lg:text-2xl">You may also like</h2>
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
                        {similar.map((item) => (
                            <ProductCard key={item.id} product={item} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
