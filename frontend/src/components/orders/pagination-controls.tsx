"use client";

import { useMemo, useState } from "react";
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";

/** Client-side pagination over an already-fetched list. */
export function usePagination<T>(items: T[], pageSize = 10) {
    const [page, setPage] = useState(1);
    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    const safePage = Math.min(page, totalPages);

    const pageItems = useMemo(
        () => items.slice((safePage - 1) * pageSize, safePage * pageSize),
        [items, safePage, pageSize],
    );

    return { page: safePage, setPage, totalPages, pageItems, pageSize, total: items.length };
}

function pageNumbers(page: number, totalPages: number): (number | "ellipsis")[] {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages = new Set([1, 2, page - 1, page, page + 1, totalPages - 1, totalPages]);
    const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
    const result: (number | "ellipsis")[] = [];
    sorted.forEach((p, index) => {
        if (index > 0 && p - sorted[index - 1] > 1) result.push("ellipsis");
        result.push(p);
    });
    return result;
}

export function PaginationControls({
    page,
    totalPages,
    total,
    pageSize,
    onPageChange,
}: {
    page: number;
    totalPages: number;
    total: number;
    pageSize: number;
    onPageChange: (page: number) => void;
}) {
    if (totalPages <= 1) return null;
    const from = (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, total);

    return (
        <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
                Showing {from} to {to} of {total} entries
            </p>
            <Pagination className="mx-0 w-auto justify-start overflow-x-auto sm:justify-end">
                <PaginationContent>
                    <PaginationItem>
                        <PaginationPrevious
                            href="#"
                            aria-disabled={page === 1}
                            tabIndex={page === 1 ? -1 : undefined}
                            onClick={(e) => {
                                e.preventDefault();
                                if (page > 1) onPageChange(page - 1);
                            }}
                            className={page === 1 ? "pointer-events-none h-10 opacity-50 sm:h-8" : "h-10 cursor-pointer sm:h-8"}
                        />
                    </PaginationItem>
                    {pageNumbers(page, totalPages).map((entry, index) =>
                        entry === "ellipsis" ? (
                            <PaginationItem key={`ellipsis-${index}`}>
                                <PaginationEllipsis />
                            </PaginationItem>
                        ) : (
                            <PaginationItem key={entry}>
                                <PaginationLink
                                    href="#"
                                    isActive={page === entry}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        onPageChange(entry);
                                    }}
                                    className="size-10 cursor-pointer sm:size-8">
                                    {entry}
                                </PaginationLink>
                            </PaginationItem>
                        ),
                    )}
                    <PaginationItem>
                        <PaginationNext
                            href="#"
                            aria-disabled={page === totalPages}
                            tabIndex={page === totalPages ? -1 : undefined}
                            onClick={(e) => {
                                e.preventDefault();
                                if (page < totalPages) onPageChange(page + 1);
                            }}
                            className={page === totalPages ? "pointer-events-none h-10 opacity-50 sm:h-8" : "h-10 cursor-pointer sm:h-8"}
                        />
                    </PaginationItem>
                </PaginationContent>
            </Pagination>
        </div>
    );
}
