"use client";

// Sales & earnings: platform product sell kore, 10% commission kete
// seller amount pay. Data API theke ashe — ekhane kono mock row nai.
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { PaginationControls, usePagination } from "@/components/orders/pagination-controls";
import { formatDate, formatMoney, type Sale } from "@/types/order.type";
import { useCurrencyVersion } from '@/lib/currency';

export default function SalesHistory({ sales }: { sales: Sale[] }) {
    useCurrencyVersion();
    const pageSize = 10;
    const { page, setPage, totalPages, pageItems, total } = usePagination(sales, pageSize);

    return (
        <div>
            <div className="-mx-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0">
                <Table className="min-w-[480px] sm:min-w-[560px]">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Product</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Sale amount</TableHead>
                            <TableHead className="text-right">Commission (10%)</TableHead>
                            <TableHead className="text-right">You receive</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pageItems.map((sale, index) => (
                            <TableRow key={sale.id || index}>
                                <TableCell className="max-w-56">
                                    <span className="line-clamp-2 break-words font-medium">{sale.title}</span>
                                </TableCell>
                                <TableCell className="whitespace-nowrap">{formatDate(sale.date)}</TableCell>
                                <TableCell className="whitespace-nowrap text-right">{formatMoney(sale.gross)}</TableCell>
                                <TableCell className="whitespace-nowrap text-right text-muted-foreground">
                                    −{formatMoney(sale.commission)}
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-right font-medium text-primary">
                                    {formatMoney(sale.sellerAmount)}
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
