'use client';

// Feed-style product card: upore seller row, compact chobi (4/3).
// Chobir niche ager jaygay like (bame, count heart-er pashe ek line-e)
// + save (dane), Instagram style. Double-tap-e majhkhane heart burst.
// Like backend-e save hoy, optimistic instant, guest hole login.
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, Heart, MapPin, ShoppingCart, Star, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { conditionLabel, formatPrice, parseProductImages } from '@/lib/product-images';
import { cn } from '@/lib/utils';
import type { ProductItem } from '@/types/products.type';
import { useCart } from '@/hooks/useCart';
import { useProductReactions } from '@/hooks/useProductReactions';
import { useLanguage } from '@/hooks/useLanguage';
import { useCurrencyVersion } from '@/lib/currency';
import { isDemoId, syncMyLikes, toggleLikeApi } from '@/lib/product-likes';
import { formatCount } from '@/lib/format-count';
import { useUser } from '@/hooks/useUser';

export default function ProductCard({ product }: { product: ProductItem }) {
    useCurrencyVersion(); // location currency bodlale price update
    const router = useRouter();
    const t = useLanguage((state) => state.t);
    useLanguage((state) => state.code);
    const addItem = useCart((state) => state.addItem);
    const liked = useProductReactions((state) => state.likedIds.includes(product.id));
    const saved = useProductReactions((state) => state.savedIds.includes(product.id));
    const toggleLike = useProductReactions((state) => state.toggleLike);
    const like = useProductReactions((state) => state.like);
    const toggleSave = useProductReactions((state) => state.toggleSave);
    const { user, loading: userLoading } = useUser();
    const [likeCount, setLikeCount] = useState(product.likeCount ?? 0);
    const [likeBusy, setLikeBusy] = useState(false);

    useEffect(() => {
        setLikeCount(product.likeCount ?? 0);
    }, [product.likeCount]);

    useEffect(() => {
        if (user) void syncMyLikes();
    }, [user]);

    const href = `/products/${product.id}`;
    const stockOut =
        product.status === 'OUT_OF_STOCK' ||
        (product.quantity !== undefined && product.quantity <= 0);
    const unavailable =
        stockOut ||
        product.status === 'UNAVAILABLE' ||
        Boolean(product.status && product.status !== 'ACTIVE');
    const image = parseProductImages(product.images, product.thumbnail)[0] || '/logo.png';
    const sellerName = product.seller?.name || 'Opperd Seller';
    const sellerImage = product.seller?.image || undefined;
    const subtitle = product.location || product.category?.name || 'Opperd marketplace';

    // Optimistic: click-er sathe sathe cart count update (local store),
    // button-e instant "Added" feedback. Add fail hole ager cart
    // state rollback kore toast-e janai.
    const [added, setAdded] = useState(false);
    const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Double-tap like: prothom tap-e ektu wait kori — dwitiyo tap ele
    // like + heart burst, na ele product page-e jai.
    const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [burstKey, setBurstKey] = useState(0);
    const burstTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
        () => () => {
            if (addedTimer.current) clearTimeout(addedTimer.current);
            if (tapTimer.current) clearTimeout(tapTimer.current);
            if (burstTimer.current) clearTimeout(burstTimer.current);
        },
        [],
    );

    // Like: instant optimistic, backend pichone. Guest hole login-e
    // pathai (fire eshe ekhanei thakbe). Demo card-e local-i thake.
    const handleLike = async (onlyLike = false) => {
        if (onlyLike && liked) return;
        if (isDemoId(product.id)) {
            if (onlyLike) like(product.id);
            else toggleLike(product.id);
            setLikeCount((count) =>
                Math.max(0, count + (onlyLike ? 1 : liked ? -1 : 1)),
            );
            return;
        }
        if (!userLoading && !user) {
            router.push(`/login?redirect=${encodeURIComponent(href)}`);
            return;
        }
        if (likeBusy) return;
        setLikeBusy(true);
        const wasLiked = liked;
        toggleLike(product.id);
        setLikeCount((count) => Math.max(0, count + (wasLiked ? -1 : 1)));
        const result = await toggleLikeApi(product.id);
        if (result) {
            setLikeCount(result.likeCount);
            if (result.liked !== !wasLiked) toggleLike(product.id);
        } else {
            toggleLike(product.id);
            setLikeCount((count) => Math.max(0, count + (wasLiked ? 1 : -1)));
            toast.error('Could not update like. Please try again.');
        }
        setLikeBusy(false);
    };

    const addToCart = (): boolean => {
        const snapshot = useCart.getState().items;
        try {
            addItem({
                id: product.id,
                name: product.productTitle,
                price: Number(product.price) || 0,
                currency: product.currency || 'EUR',
                image: parseProductImages(product.images, product.thumbnail)[0],
            });
            setAdded(true);
            if (addedTimer.current) clearTimeout(addedTimer.current);
            addedTimer.current = setTimeout(() => setAdded(false), 1600);
            return true;
        } catch {
            useCart.setState({ items: snapshot });
            toast.error('Could not add to cart. Please try again.');
            return false;
        }
    };

    const handleImageTap = () => {
        if (tapTimer.current) {
            // double-tap: navigation batil, like + majhkhane heart burst
            clearTimeout(tapTimer.current);
            tapTimer.current = null;
            void handleLike(true);
            setBurstKey((key) => key + 1);
            if (burstTimer.current) clearTimeout(burstTimer.current);
            burstTimer.current = setTimeout(() => setBurstKey(0), 850);
            return;
        }
        tapTimer.current = setTimeout(() => {
            tapTimer.current = null;
            router.push(href);
        }, 260);
    };

    return (
        <Card
            data-product-card
            className="flex w-full min-w-0 flex-col justify-between overflow-hidden border border-transparent pt-0 pb-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)] sm:pb-3"
        >
            <div>
                {/* Seller row — post header-er vibe, Opperd blue ring */}
                <div className="flex items-center gap-2 px-2.5 py-2 sm:px-3">
                    <span className="shrink-0 rounded-full bg-gradient-to-tr from-blue-700 via-blue-500 to-sky-300 p-[2px]">
                        <Avatar className="h-7 w-7 ring-2 ring-background">
                            {sellerImage ? <AvatarImage src={sellerImage} alt={sellerName} /> : null}
                            <AvatarFallback className="bg-blue-50 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                {sellerName.charAt(0).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                    </span>
                    <div className="min-w-0 flex-1 leading-tight">
                        <p className="truncate text-[13px] font-medium sm:text-sm">{sellerName}</p>
                        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">{subtitle}</p>
                    </div>
                    {product.productCondition && (
                        <Badge
                            variant="secondary"
                            className="max-w-[40%] shrink-0 truncate rounded-full px-2 py-0.5 text-[10px] font-medium sm:text-[11px]"
                        >
                            {conditionLabel(product.productCondition)}
                        </Badge>
                    )}
                </div>

                <CardContent className="px-0 pt-0">
                    <button
                        type="button"
                        onClick={handleImageTap}
                        aria-label={`View details: ${product.productTitle}. Double tap to like.`}
                        className="relative block aspect-[4/3] w-full cursor-pointer overflow-hidden bg-muted select-none"
                    >
                        <Image
                            src={image}
                            alt={product.productTitle || 'Product Image'}
                            fill
                            draggable={false}
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 25vw"
                            className="object-cover transition-transform duration-300 hover:scale-105"
                        />
                        {stockOut && (
                            <span className="absolute top-2 left-2 z-10 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                                Stock out
                            </span>
                        )}
                        {burstKey > 0 && (
                            <span
                                key={burstKey}
                                aria-hidden="true"
                                className="heart-burst pointer-events-none absolute inset-0 flex items-center justify-center"
                            >
                                <Heart className="h-20 w-20 fill-white text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)]" />
                            </span>
                        )}
                    </button>
                </CardContent>

                {/* Like / save action row — ager jayga: like bame
                    (count heart-er pashe ek line-e), save dane */}
                <div className="flex items-center justify-between px-1.5 sm:px-2">
                    <button
                        type="button"
                        onClick={() => void handleLike()}
                        aria-pressed={liked}
                        aria-label={liked ? `Unlike ${product.productTitle}` : `Like ${product.productTitle}`}
                        className="flex h-9 cursor-pointer items-center gap-1 rounded-full px-1.5 transition-colors hover:bg-blue-50 dark:hover:bg-blue-950"
                    >
                        <Heart
                            key={liked ? 'liked' : 'unliked'}
                            className={cn(
                                'h-5 w-5 transition-colors',
                                liked
                                    ? 'heart-pop fill-blue-600 text-blue-600 dark:fill-blue-400 dark:text-blue-400'
                                    : 'text-foreground',
                            )}
                        />
                        <span className="text-xs leading-none font-medium tabular-nums text-foreground">
                            {formatCount(likeCount)}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => toggleSave(product.id)}
                        aria-pressed={saved}
                        aria-label={saved ? `Remove ${product.productTitle} from saved` : `Save ${product.productTitle}`}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-blue-50 dark:hover:bg-blue-950"
                    >
                        <Bookmark
                            key={saved ? 'saved' : 'unsaved'}
                            className={cn(
                                'h-5 w-5 transition-colors',
                                saved
                                    ? 'heart-pop fill-blue-600 text-blue-600 dark:fill-blue-400 dark:text-blue-400'
                                    : 'text-foreground',
                            )}
                        />
                    </button>
                </div>

                <div className="px-2.5 sm:px-3">
                    <h3 className="line-clamp-1 text-[13px] font-medium break-words sm:text-sm">
                        <Link href={href} className="hover:underline">
                            {product.productTitle}
                        </Link>
                    </h3>
                    <p className="mt-0.5 hidden line-clamp-1 text-xs break-words text-muted-foreground sm:block">
                        {product.description || 'Second-hand product in good condition.'}
                    </p>
                    {(product.ratingCount ?? 0) > 0 && (
                        <p className="mt-1 flex items-center gap-1 text-xs font-medium">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            <span>{(product.ratingAvg ?? 0).toFixed(1)}</span>
                            <span className="text-muted-foreground">
                                ({formatCount(product.ratingCount ?? 0)})
                            </span>
                        </p>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-base font-semibold break-all text-foreground sm:text-lg">
                            {formatPrice(product.price, product.currency)}
                        </span>
                    </div>
                    {product.quantity !== undefined && (
                        <p className={`mt-0.5 text-[11px] font-medium sm:text-xs ${stockOut ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                            {stockOut ? 'Stock out' : `${product.quantity} in stock`}
                        </p>
                    )}
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-muted-foreground sm:text-xs">
                        {product.location ? (
                            <>
                                <MapPin className="h-3 w-3 shrink-0" />
                                <span className="truncate">{product.location}</span>
                            </>
                        ) : (
                            'Shipping calculated at checkout'
                        )}
                    </p>
                </div>
            </div>

            <CardFooter className="flex-col items-stretch gap-1.5 px-2.5 pt-2 sm:px-3">
                <Button
                    type="button"
                    disabled={unavailable}
                    aria-label={stockOut ? `Stock out: ${product.productTitle}` : `Buy now: ${product.productTitle}`}
                    onClick={() => {
                        if (addToCart()) router.push('/checkout');
                    }}
                    className="h-9 w-full bg-brand-gradient px-2 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50 sm:text-sm"
                >
                    <Zap className="h-4 w-4 shrink-0" />
                    {stockOut ? 'Stock out' : t('buyNow')}
                </Button>
                <div className="grid grid-cols-2 gap-1.5">
                    <Button
                        asChild
                        variant="outline"
                        className="h-9 min-w-0 border-blue-600/30 px-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50 sm:px-2 sm:text-[13px] dark:hover:bg-blue-950"
                    >
                        <Link href={href} aria-label={`View details: ${product.productTitle}`} className="truncate">{t('viewDetails')}</Link>
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={unavailable}
                        aria-label={`Add to cart: ${product.productTitle}`}
                        onClick={() => {
                            if (!addToCart()) return;
                            toast.success('Added to cart', {
                                description: product.productTitle,
                                action: {
                                    label: 'View cart',
                                    onClick: () => router.push('/cart'),
                                },
                            });
                        }}
                        className="h-9 min-w-0 border-blue-600/30 px-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50 sm:px-2 sm:text-[13px] dark:hover:bg-blue-950"
                    >
                        {added ? (
                            <>
                                <Check className="h-4 w-4 shrink-0" />
                                <span className="truncate">Added</span>
                            </>
                        ) : (
                            <>
                                <ShoppingCart className="h-4 w-4 shrink-0" />
                                <span className="truncate">{t('addToCart')}</span>
                            </>
                        )}
                    </Button>
                </div>
            </CardFooter>
        </Card>
    );
}
