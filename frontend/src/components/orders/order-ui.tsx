"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, Inbox } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { prettyStatus } from "@/types/order.type";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
    // order
    PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    CONFIRMED: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    PROCESSING: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    SHIPPED: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
    OUT_FOR_DELIVERY: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
    DELIVERED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    CANCELLED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    REFUNDED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    RETURNED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    // payment
    PAID: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    COMPLETED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    FAILED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    UNPAID: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    // product / user
    ACTIVE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    APPROVED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    SOLD: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
    DRAFT: "bg-slate-200 text-slate-700 dark:bg-neutral-800 dark:text-neutral-300",
    PENDING_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    IN_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    RESERVED: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
    EXPIRED: "bg-slate-200 text-slate-700 dark:bg-neutral-800 dark:text-neutral-300",
    BANNED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    UNAVAILABLE: "bg-slate-200 text-slate-700 dark:bg-neutral-800 dark:text-neutral-300",
    OUT_OF_STOCK: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    // seller / KYC / payout
    SUSPENDED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    REJECTED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    VERIFIED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    NOT_SUBMITTED: "bg-slate-200 text-slate-700 dark:bg-neutral-800 dark:text-neutral-300",
    BLOCKED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    DELETED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
    const key = (status || "PENDING").toUpperCase();
    return (
        <Badge
            variant="secondary"
            className={cn("whitespace-nowrap border-transparent", STATUS_STYLES[key], className)}>
            {prettyStatus(key)}
        </Badge>
    );
}

export function ErrorState({
    title = "Something went wrong",
    message,
    showLogin = false,
}: {
    title?: string;
    message: string;
    showLogin?: boolean;
}) {
    const router = useRouter();
    const pathname = usePathname();
    return (
        <div className="flex flex-col items-center px-4 py-8 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" strokeWidth={1.5} />
            <p className="mt-3 font-medium">{title}</p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
                {showLogin ? (
                    <Button asChild className="h-11 px-5 sm:h-9">
                        <Link href={`/login?redirect=${encodeURIComponent(pathname)}`}>Log in</Link>
                    </Button>
                ) : null}
                <Button
                    type="button"
                    variant="outline"
                    className="h-11 cursor-pointer px-5 sm:h-9"
                    onClick={() => router.refresh()}>
                    Try again
                </Button>
            </div>
        </div>
    );
}

export function EmptyState({
    title,
    message,
    actionHref,
    actionLabel,
}: {
    title: string;
    message: string;
    actionHref?: string;
    actionLabel?: string;
}) {
    return (
        <div className="flex flex-col items-center px-4 py-8 text-center">
            <Inbox className="h-8 w-8 text-muted-foreground" strokeWidth={1.5} />
            <p className="mt-3 font-medium">{title}</p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
            {actionHref && actionLabel ? (
                <Button asChild className="mt-5 h-11 px-5 sm:h-9">
                    <Link href={actionHref}>{actionLabel}</Link>
                </Button>
            ) : null}
        </div>
    );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
    return (
        <div className="flex flex-col gap-3" aria-label="Loading">
            {Array.from({ length: rows }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full" />
            ))}
        </div>
    );
}

export function CardsSkeleton({ cards = 4 }: { cards?: number }) {
    return (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: cards }).map((_, index) => (
                <Skeleton key={index} className="h-28 w-full" />
            ))}
        </div>
    );
}
