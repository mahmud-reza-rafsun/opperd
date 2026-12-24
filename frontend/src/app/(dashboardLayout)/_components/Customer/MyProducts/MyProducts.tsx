"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/orders/order-ui";
import { PaginationControls, usePagination } from "@/components/orders/pagination-controls";
import { ProductThumb } from "@/components/orders/product-thumb";
import { formatDate, formatMoney, type MyProduct } from "@/types/order.type";

export default function MyProducts({ products }: { products: MyProduct[] }) {
    const pageSize = 8;
    const { page, setPage, totalPages, pageItems, total } = usePagination(products, pageSize);

    return (
        <div>
            <ul className="flex flex-col divide-y">
                {pageItems.map((product) => (
                    <li key={product.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0 sm:gap-4">
                        <ProductThumb src={product.image} alt={product.title} />
                        <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 break-words font-medium">{product.title}</p>
                            <p className="text-sm text-muted-foreground">
                                {formatMoney(product.price)}
                                {product.createdAt ? ` · Posted ${formatDate(product.createdAt)}` : ""}
                            </p>
                        </div>
                        <StatusBadge status={product.status} />
                        <Button asChild variant="outline" size="sm" className="hidden h-9 px-3 sm:inline-flex sm:h-8">
                            <Link href={`/products/${product.id}`}>View</Link>
                        </Button>
                    </li>
                ))}
            </ul>
            <PaginationControls
                page={page}
                totalPages={totalPages}
                total={total}
                pageSize={pageSize}
                onPageChange={setPage}
            />
        </div>
    );
}
