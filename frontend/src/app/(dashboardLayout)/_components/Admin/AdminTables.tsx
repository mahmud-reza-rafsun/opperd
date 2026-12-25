"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { approveProduct, refundOrder, updateOrderStatus } from "@/components/actions/order.action";
import { Badge } from "@/components/ui/badge";
import { useUser } from "@/hooks/useUser";
import { ProductManageActions } from "./ProductManageActions";
import { StatusBadge } from "@/components/orders/order-ui";
import { OrderProgressMini } from "@/components/orders/order-timeline";
import { PaginationControls, usePagination } from "@/components/orders/pagination-controls";
import { ProductThumb } from "@/components/orders/product-thumb";
import {
    formatDate,
    formatDateTime,
    formatMoney,
    NEXT_ORDER_STATUSES,
    prettyStatus,
    type DashboardUser,
    type MyProduct,
    type Order,
} from "@/types/order.type";
import { useCurrencyVersion } from "@/lib/currency";

export function AdminUsersTable({ users }: { users: DashboardUser[] }) {
    const pageSize = 10;
    const { page, setPage, totalPages, pageItems, total } = usePagination(users, pageSize);

    return (
        <div>
            <div className="-mx-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0">
                <Table className="min-w-[440px] sm:min-w-[640px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead className="hidden sm:table-cell">Email</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="hidden md:table-cell">Joined</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pageItems.map((user) => (
                            <TableRow key={user.id || user.email}>
                                <TableCell className="font-medium">
                                    {user.name}
                                    <span className="block text-xs font-normal break-all text-muted-foreground sm:hidden">{user.email}</span>
                                </TableCell>
                                <TableCell className="hidden break-all sm:table-cell">{user.email}</TableCell>
                                <TableCell>
                                    <StatusBadge status={user.role} />
                                </TableCell>
                                <TableCell>
                                    <StatusBadge status={user.status} />
                                </TableCell>
                                <TableCell className="hidden whitespace-nowrap md:table-cell">{formatDate(user.createdAt)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <PaginationControls page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />
        </div>
    );
}

const APPROVABLE_STATUSES = ["PENDING", "PENDING_REVIEW", "IN_REVIEW", "DRAFT"];

function ApproveButton({ product }: { product: MyProduct }) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [approved, setApproved] = useState(false);

    if (approved || !APPROVABLE_STATUSES.includes(product.status)) {
        return approved ? (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600">
                <CheckCircle2 className="h-4 w-4" /> Approved
            </span>
        ) : null;
    }

    return (
        <Button
            size="sm"
            className="h-9 px-3 sm:h-8"
            disabled={isPending}
            onClick={() =>
                startTransition(async () => {
                    const res = await approveProduct(product.id);
                    if (res.success) {
                        setApproved(true);
                        toast.success("Product approved");
                        router.refresh();
                    } else {
                        toast.error(res.error || "Could not approve the product.");
                    }
                })
            }>
            {isPending ? "Approving..." : "Approve"}
        </Button>
    );
}

export function AdminProductsTable({ products }: { products: MyProduct[] }) {
    useCurrencyVersion();
    const { user } = useUser();
    const pageSize = 10;
    const { page, setPage, totalPages, pageItems, total } = usePagination(products, pageSize);

    return (
        <div>
            <div className="-mx-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0">
                <Table className="min-w-[460px] sm:min-w-[720px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Product</TableHead>
                            <TableHead className="hidden sm:table-cell">Seller</TableHead>
                            <TableHead>Price</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="hidden md:table-cell">Posted</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pageItems.map((product) => (
                            <TableRow key={product.id}>
                                <TableCell className="max-w-72">
                                    <div className="flex items-center gap-3">
                                        <ProductThumb src={product.image} alt={product.title} className="h-11 w-11 sm:h-12 sm:w-12" sizes="48px" />
                                        <span className="min-w-0">
                                            <Link href={`/products/${product.id}`} className="line-clamp-2 break-words font-medium hover:text-primary hover:underline">
                                                {product.title}
                                            </Link>
                                            {product.sellerName ? (
                                                <span className="block truncate text-xs text-muted-foreground sm:hidden">{product.sellerName}</span>
                                            ) : null}
                                        </span>
                                    </div>
                                </TableCell>
                                <TableCell className="hidden sm:table-cell">
                                    <span className="flex flex-wrap items-center gap-1.5 font-medium">
                                        {product.sellerName || "—"}
                                        {user?.id && product.sellerId === user.id ? (
                                            <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                                                Your product
                                            </Badge>
                                        ) : null}
                                    </span>
                                    {product.sellerEmail ? (
                                        <span className="block break-all text-xs text-muted-foreground">{product.sellerEmail}</span>
                                    ) : null}
                                </TableCell>
                                <TableCell className="whitespace-nowrap font-medium">{formatMoney(product.price)}</TableCell>
                                <TableCell>
                                    <StatusBadge status={product.status} />
                                </TableCell>
                                <TableCell className="hidden whitespace-nowrap md:table-cell">{formatDate(product.createdAt)}</TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap items-center justify-end gap-2">
                                        <ApproveButton product={product} />
                                        <ProductManageActions product={product} />
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <PaginationControls page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />
        </div>
    );
}

function OrderStatusSelect({ order }: { order: Order }) {
    const router = useRouter();
    const [status, setStatus] = useState(order.status);
    const [isPending, startTransition] = useTransition();

    // Shudhu porer dhap select kora jabe (backend-o sequential) —
    // timeline-er proti dhaper somoy thik thakbe.
    const options = [status, ...(NEXT_ORDER_STATUSES[status] ?? [])];

    return (
        <div className="flex items-center gap-2">
            <Select
                value={status}
                disabled={isPending}
                onValueChange={(next) => {
                    const previous = status;
                    setStatus(next);
                    startTransition(async () => {
                        const res = await updateOrderStatus(order.id, next);
                        if (res.success) {
                            toast.success(`Order status updated to ${prettyStatus(next)}`);
                            router.refresh();
                        } else {
                            setStatus(previous);
                            toast.error(res.error || "Could not update the order status.");
                        }
                    });
                }}>
                <SelectTrigger className="h-10 w-36 sm:h-9 sm:w-44" aria-label={`Status for order ${order.id}`}>
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option} value={option}>
                            {prettyStatus(option)}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {isPending ? <Skeleton className="h-4 w-16 shrink-0" aria-label="Updating status" /> : null}
        </div>
    );
}

function RefundButton({ order }: { order: Order }) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const paid = ["PAID", "COMPLETED"].includes(
        String(order.paymentStatus || "").toUpperCase(),
    );
    if (!paid) return null;
    return (
        <Button
            variant="outline"
            size="sm"
            className="h-9 px-3 text-destructive sm:h-8"
            disabled={isPending}
            onClick={() => {
                if (!window.confirm("Refund this order to the original payment method?")) return;
                startTransition(async () => {
                    const result = await refundOrder(order.id);
                    if (result.success) {
                        toast.success("Refund processed");
                        router.refresh();
                    } else {
                        toast.error(result.error || "Refund failed");
                    }
                });
            }}>
            {isPending ? <Skeleton className="h-3 w-10" /> : "Refund"}
        </Button>
    );
}

export function AdminOrdersTable({ orders }: { orders: Order[] }) {
    useCurrencyVersion();
    const pageSize = 10;
    const { page, setPage, totalPages, pageItems, total } = usePagination(orders, pageSize);

    return (
        <div>
            <div className="-mx-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0">
                <Table className="min-w-[560px] sm:min-w-[820px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Order</TableHead>
                            <TableHead>Customer</TableHead>
                            <TableHead className="hidden md:table-cell">Date</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead className="hidden sm:table-cell">Payment</TableHead>
                            <TableHead>Tracking status</TableHead>
                            <TableHead className="text-right">View</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pageItems.map((order) => (
                            <TableRow key={order.id}>
                                <TableCell className="font-medium" title={order.id}>
                                    #{order.id.slice(0, 8)}
                                </TableCell>
                                <TableCell>
                                    <span className="block font-medium">{order.customerName || order.shippingName || "—"}</span>
                                    {order.customerEmail ? (
                                        <span className="block break-all text-xs text-muted-foreground">{order.customerEmail}</span>
                                    ) : null}
                                </TableCell>
                                <TableCell className="hidden whitespace-nowrap md:table-cell">{formatDate(order.createdAt)}</TableCell>
                                <TableCell className="whitespace-nowrap font-medium">{formatMoney(order.total)}</TableCell>
                                <TableCell className="hidden sm:table-cell">
                                    <StatusBadge status={order.paymentStatus} />
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-col items-start gap-1.5">
                                        <OrderStatusSelect order={order} />
                                        <OrderProgressMini order={order} />
                                        {order.updatedAt ? (
                                            <span className="text-xs whitespace-nowrap text-muted-foreground">
                                                Updated {formatDateTime(order.updatedAt)}
                                            </span>
                                        ) : null}
                                        {order.trackingNumber ? (
                                            <span className="text-xs break-all text-muted-foreground">
                                                Tracking: {order.trackingNumber}
                                            </span>
                                        ) : null}
                                    </div>
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        <RefundButton order={order} />
                                        <Button asChild variant="outline" size="sm" className="h-9 px-3 sm:h-8">
                                            <Link href={`/orders/${order.id}`}>Track</Link>
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <PaginationControls page={page} totalPages={totalPages} total={total} pageSize={pageSize} onPageChange={setPage} />
        </div>
    );
}
