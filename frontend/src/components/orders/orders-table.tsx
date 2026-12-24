"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/orders/order-ui";
import { PaginationControls, usePagination } from "@/components/orders/pagination-controls";
import { formatDate, formatMoney, type Order } from "@/types/order.type";

export function OrdersTable({ orders, pageSize = 10 }: { orders: Order[]; pageSize?: number }) {
    const { page, setPage, totalPages, pageItems, total } = usePagination(orders, pageSize);

    return (
        <div>
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <Table className="min-w-[620px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Order</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Items</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead>Payment</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pageItems.map((order) => (
                            <TableRow key={order.id}>
                                <TableCell className="max-w-40 truncate font-medium" title={order.id}>
                                    #{order.id.slice(0, 8)}
                                </TableCell>
                                <TableCell className="whitespace-nowrap">{formatDate(order.createdAt)}</TableCell>
                                <TableCell>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</TableCell>
                                <TableCell className="whitespace-nowrap font-medium">{formatMoney(order.total)}</TableCell>
                                <TableCell>
                                    <StatusBadge status={order.paymentStatus} />
                                </TableCell>
                                <TableCell>
                                    <StatusBadge status={order.status} />
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button asChild variant="outline" size="sm" className="h-9 px-3 sm:h-8">
                                        <Link href={`/orders/${order.id}`}>Track</Link>
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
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
