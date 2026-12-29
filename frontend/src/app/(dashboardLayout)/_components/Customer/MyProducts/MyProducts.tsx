"use client";

// Nijer product-er profile grid: 3-column square chobi, niche price +
// status overlay, click-e product details. Data dashboard API thekei
// ashe — demo product ekhane kokhonoi boshe na.
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    deleteProductAction,
    updateProductStockAction,
    type ProductAvailability,
} from "../../Admin/product-manage.action";
import { formatCount } from "@/lib/format-count";
import { ProductThumb } from "@/components/orders/product-thumb";
import { formatMoney, prettyStatus, type MyProduct } from "@/types/order.type";
import { useCurrencyVersion } from '@/lib/currency';

// Nijer product-er stock control: available / not available /
// stock out + quantity, ar delete. Backend owner check kore.
function OwnerStockControl({ product }: { product: MyProduct }) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [availability, setAvailability] = useState<ProductAvailability>(
        product.status === "UNAVAILABLE" || product.status === "OUT_OF_STOCK"
            ? product.status
            : "ACTIVE",
    );
    const [quantity, setQuantity] = useState(String(product.quantity ?? 1));
    const changed =
        availability !==
            (product.status === "UNAVAILABLE" ||
            product.status === "OUT_OF_STOCK"
                ? product.status
                : "ACTIVE") ||
        Number(quantity) !== (product.quantity ?? 1);

    if (["BANNED", "SOLD", "RESERVED"].includes(product.status)) return null;

    return (
        <div className="mt-1.5 grid gap-1.5">
            <Select
                value={availability}
                onValueChange={(next) => {
                    const value = next as ProductAvailability;
                    setAvailability(value);
                    if (value === "OUT_OF_STOCK") setQuantity("0");
                    if (value === "ACTIVE" && Number(quantity) <= 0)
                        setQuantity("1");
                }}>
                <SelectTrigger
                    className="h-9 w-full text-xs"
                    aria-label={`Availability for ${product.title}`}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="ACTIVE">Available</SelectItem>
                    <SelectItem value="UNAVAILABLE">Not available</SelectItem>
                    <SelectItem value="OUT_OF_STOCK">Stock out</SelectItem>
                </SelectContent>
            </Select>
            <div className="flex gap-1.5">
                <Input
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="h-9 min-w-0 flex-1 text-xs"
                    aria-label={`Quantity for ${product.title}`}
                />
                <Button
                    size="sm"
                    className="h-9 shrink-0 px-2 text-xs"
                    disabled={!changed || isPending}
                    onClick={() =>
                        startTransition(async () => {
                            const res = await updateProductStockAction(
                                product.id,
                                availability,
                                Number(quantity),
                            );
                            if (res.success) {
                                toast.success("Stock updated");
                                router.refresh();
                            } else {
                                toast.error(
                                    res.error || "Could not update stock.",
                                );
                            }
                        })
                    }>
                    Save
                </Button>
            </div>
            <Button
                size="sm"
                variant="outline"
                className="h-8 px-2 text-xs text-destructive hover:text-destructive"
                disabled={isPending}
                onClick={() => {
                    if (!window.confirm(`Delete "${product.title}"?`)) return;
                    startTransition(async () => {
                        const res = await deleteProductAction(product.id);
                        if (res.success) {
                            toast.success("Product deleted");
                            router.refresh();
                        } else {
                            toast.error(
                                res.error || "Could not delete the product.",
                            );
                        }
                    });
                }}>
                Delete
            </Button>
        </div>
    );
}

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
                            {prettyStatus(product.status)}{product.quantity !== undefined ? ` · Qty ${product.quantity}` : ""}
                        </span>
                        <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent px-2 pt-5 pb-1.5 text-xs font-medium text-white sm:text-sm">
                            <span className="text-[10px] tabular-nums sm:text-[11px]">
                                {formatCount(product.likeCount ?? 0)}
                            </span>
                            <span className="truncate">{formatMoney(product.price)}</span>
                        </span>
                    </Link>
                    <OwnerStockControl product={product} />
                </li>
            ))}
        </ul>
    );
}
