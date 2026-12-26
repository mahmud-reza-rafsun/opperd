"use client";

// Nijer product-er profile grid: 3-column square chobi, niche price +
// status overlay, click-e product details. Data dashboard API thekei
// ashe — demo product ekhane kokhonoi boshe na.
import Link from "next/link";
import { Heart } from "lucide-react";
import { formatCount } from "@/lib/format-count";
import { ProductThumb } from "@/components/orders/product-thumb";
import { formatMoney, prettyStatus, type MyProduct } from "@/types/order.type";
import { useCurrencyVersion } from '@/lib/currency';

export default function MyProducts({ products }: { products: MyProduct[] }) {
    useCurrencyVersion();
    return (
        <ul data-profile-product-grid className="grid grid-cols-3 gap-1 sm:gap-2">
            {products.map((product) => (
                <li key={product.id} className="min-w-0">
                    <Link
                        href={`/products/${product.id}`}
                        aria-label={`${product.title}, ${formatMoney(product.price)}, ${prettyStatus(product.status)}`}
                        className="group relative block overflow-hidden rounded-md bg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                        <ProductThumb
                            src={product.image}
                            alt={product.title}
                            sizes="(max-width: 640px) 33vw, 220px"
                            className="aspect-square h-auto w-full rounded-md transition-transform duration-300 group-hover:scale-105 sm:h-auto sm:w-full"
                        />
                        {/* hover-e halka dark + title */}
                        <span
                            aria-hidden="true"
                            className="absolute inset-0 flex items-center justify-center bg-black/45 p-2 text-center text-xs font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                        >
                            <span className="line-clamp-3 break-words">{product.title}</span>
                        </span>
                        <span className="absolute top-1.5 left-1.5 max-w-[calc(100%-0.75rem)] truncate rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm sm:text-[11px]">
                            {prettyStatus(product.status)}
                        </span>
                        <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent px-2 pt-5 pb-1.5 text-xs font-medium text-white sm:text-sm">
                            <span className="flex items-center gap-0.5 text-[10px] sm:text-[11px]">
                                <Heart className="h-3 w-3 fill-white" />
                                {formatCount(product.likeCount ?? 0)}
                            </span>
                            <span className="truncate">{formatMoney(product.price)}</span>
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
