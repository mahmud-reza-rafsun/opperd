"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import {
    setSellerKycAction,
    setSellerPayoutStatusAction,
    setSellerStatusAction,
} from "@/components/actions/seller.action";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { EmptyState, StatusBadge } from "@/components/orders/order-ui";
import { formatDate, formatMoney } from "@/types/order.type";
import {
    hasTradeLicense,
    isVerifiedSeller,
    type AdminSeller,
    type PayoutRequest,
} from "@/types/seller.type";
import { KycBadge } from "../Customer/Seller/KycCard";
import { useCurrencyVersion } from '@/lib/currency';
import { useUser } from "@/hooks/useUser";

// Admin sellers: shop list, KYC (NID + trade license — shudhu admin
// page-ei dekha jay), suspend/activate, payout request approve.
export default function SellersAdmin({
    sellers,
    payoutRequests,
}: {
    sellers: AdminSeller[];
    payoutRequests: PayoutRequest[];
}) {
    useCurrencyVersion();
    const { user } = useUser();
    const canManagePayouts = user?.role === "SUPER_ADMIN";
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [busyKey, setBusyKey] = useState("");

    const run = (key: string, action: () => Promise<{ success: boolean; error?: string }>, successText: string) => {
        setBusyKey(key);
        startTransition(async () => {
            const result = await action();
            setBusyKey("");
            if (result.success) {
                toast.success(successText);
                router.refresh();
            } else {
                toast.error(result.error || "Something went wrong. Please try again.");
            }
        });
    };

    const rejectKyc = (seller: AdminSeller) => {
        const note = window.prompt(
            `Reject KYC for ${seller.shopName}? Optional note for the seller:`,
            "",
        );
        if (note === null) return;
        run(
            `kyc-${seller.id}`,
            () => setSellerKycAction(seller.id, "REJECTED", note.trim() || undefined),
            "KYC rejected",
        );
    };

    const pendingPayouts = payoutRequests.filter(
        (payout) => payout.status === "PENDING" || payout.status === "APPROVED",
    );
    const pastPayouts = payoutRequests.filter(
        (payout) => payout.status !== "PENDING" && payout.status !== "APPROVED",
    );

    const payoutRow = (payout: PayoutRequest) => (
        <TableRow key={payout.id}>
            <TableCell className="font-medium break-words">
                {payout.shopName || "—"}
                {payout.method ? <span className="block text-xs font-normal text-muted-foreground sm:hidden">{payout.method}</span> : null}
            </TableCell>
            <TableCell className="whitespace-nowrap">{formatMoney(payout.amount)}</TableCell>
            <TableCell className="hidden break-words sm:table-cell">{payout.method || "—"}</TableCell>
            <TableCell><StatusBadge status={payout.status} /></TableCell>
            <TableCell className="hidden whitespace-nowrap md:table-cell">{formatDate(payout.createdAt)}</TableCell>
            <TableCell>
                <div className="flex flex-wrap gap-1.5">
                    {canManagePayouts && payout.status === "PENDING" && (
                        <>
                            <Button
                                size="sm"
                                className="h-9 px-3 sm:h-8"
                                disabled={isPending}
                                onClick={() =>
                                    run(`payout-${payout.id}`, () => setSellerPayoutStatusAction(payout.id, "APPROVED"), "Payout approved")
                                }>
                                {busyKey === `payout-${payout.id}` ? "Working..." : "Approve"}
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-9 px-3 sm:h-8"
                                disabled={isPending}
                                onClick={() =>
                                    run(`payout-${payout.id}`, () => setSellerPayoutStatusAction(payout.id, "REJECTED"), "Payout rejected")
                                }>
                                Reject
                            </Button>
                        </>
                    )}
                    {canManagePayouts && payout.status === "APPROVED" && (
                        <Button
                            size="sm"
                            className="h-9 px-3 sm:h-8"
                            disabled={isPending}
                            onClick={() =>
                                run(`payout-${payout.id}`, () => setSellerPayoutStatusAction(payout.id, "PAID"), "Payout marked as paid")
                            }>
                            {busyKey === `payout-${payout.id}` ? "Working..." : "Mark Paid"}
                        </Button>
                    )}
                </div>
            </TableCell>
        </TableRow>
    );

    return (
        <div className="flex flex-col gap-4 sm:gap-6">
            <Card>
                    <CardHeader>
                        <CardTitle>Payout Requests</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {pendingPayouts.length === 0 && pastPayouts.length === 0 ? (
                            <EmptyState title="No payout requests yet" message="Seller payout requests will appear here for approval." />
                        ) : (
                            <div className="-mx-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0">
                                <Table className="min-w-[520px] sm:min-w-[720px]">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Shop</TableHead>
                                            <TableHead>Amount</TableHead>
                                            <TableHead className="hidden sm:table-cell">Method</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="hidden md:table-cell">Requested</TableHead>
                                            <TableHead>Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {pendingPayouts.map(payoutRow)}
                                        {pastPayouts.map(payoutRow)}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>All sellers</CardTitle>
                </CardHeader>
                <CardContent>
                    {sellers.length === 0 ? (
                        <EmptyState
                            title="No sellers yet"
                            message="Seller accounts will appear here when customers open a shop."
                        />
                    ) : (
                        <div className="-mx-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0">
                            <Table className="min-w-[680px] lg:min-w-[1080px]">
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Shop</TableHead>
                                        <TableHead>Owner</TableHead>
                                        <TableHead className="hidden lg:table-cell">Phone</TableHead>
                                        <TableHead className="hidden xl:table-cell">Payout</TableHead>
                                        <TableHead className="hidden md:table-cell">Products</TableHead>
                                        <TableHead className="hidden md:table-cell">Earning</TableHead>
                                        <TableHead className="hidden lg:table-cell">Pending Payouts</TableHead>
                                        <TableHead>KYC</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sellers.map((seller) => (
                                        <TableRow key={seller.id}>
                                            <TableCell>
                                                <p className="font-medium break-words">{seller.shopName}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {[seller.city, seller.country].filter(Boolean).join(", ") || "—"}
                                                </p>
                                                <p className="text-xs text-muted-foreground md:hidden">
                                                    {seller.productCount} products · {formatMoney(seller.totalEarning)}
                                                </p>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Avatar className="h-8 w-8 shrink-0">
                                                        {seller.ownerImage ? (
                                                            <AvatarImage src={seller.ownerImage} alt={seller.ownerName} />
                                                        ) : null}
                                                        <AvatarFallback className="bg-blue-50 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                                            {(seller.ownerName || "?").charAt(0).toUpperCase()}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="min-w-0">
                                                        <p className="font-medium break-words">{seller.ownerName}</p>
                                                        <p className="text-xs break-all text-muted-foreground">{seller.ownerEmail}</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="hidden whitespace-nowrap lg:table-cell">{seller.phone || "—"}</TableCell>
                                            <TableCell className="hidden break-words xl:table-cell">
                                                {seller.payoutMethod === "BKASH"
                                                    ? `bKash ${seller.bkashNumber ?? ""}`.trim()
                                                    : `Bank ${seller.bankName ?? ""} ${seller.bankAccountNumber ?? ""}`.trim()}
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell">{seller.productCount}</TableCell>
                                            <TableCell className="hidden whitespace-nowrap md:table-cell">{formatMoney(seller.totalEarning)}</TableCell>
                                            <TableCell className="hidden lg:table-cell">{seller.pendingPayouts}</TableCell>
                                            <TableCell>
                                                <div className="flex min-w-44 flex-col items-start gap-1.5">
                                                    <KycBadge status={seller.kycStatus} />
                                                    <p className="text-xs break-all text-muted-foreground">
                                                        NID: {seller.nidNumber || "—"}
                                                        {seller.nidCardUrl && (
                                                            <>
                                                                {" · "}
                                                                <a
                                                                    href={seller.nidCardUrl}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
                                                                    NID card <ExternalLink className="h-3 w-3" />
                                                                </a>
                                                            </>
                                                        )}
                                                    </p>
                                                    <p className="text-xs break-all text-muted-foreground">
                                                        Trade license: {seller.tradeLicenseNumber || "—"}
                                                        {seller.tradeLicenseDocUrl && (
                                                            <>
                                                                {" · "}
                                                                <a
                                                                    href={seller.tradeLicenseDocUrl}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
                                                                    Document <ExternalLink className="h-3 w-3" />
                                                                </a>
                                                            </>
                                                        )}
                                                    </p>
                                                    {!hasTradeLicense(seller) && (
                                                        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                                                            Trade license required for Verified Seller
                                                        </p>
                                                    )}
                                                    {!isVerifiedSeller(seller) && (
                                                        <div className="flex flex-wrap gap-1.5">
                                                            <Button
                                                                size="sm"
                                                                className="h-9 px-3 sm:h-8"
                                                                disabled={isPending || !hasTradeLicense(seller)}
                                                                onClick={() =>
                                                                    run(`kyc-${seller.id}`, () => setSellerKycAction(seller.id, "VERIFIED"), "KYC verified")
                                                                }>
                                                                {busyKey === `kyc-${seller.id}` ? "Working..." : "Verify"}
                                                            </Button>
                                                            {seller.kycStatus !== "REJECTED" && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-9 px-3 sm:h-8"
                                                                    disabled={isPending}
                                                                    onClick={() => rejectKyc(seller)}>
                                                                    Reject
                                                                </Button>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell><StatusBadge status={seller.status} /></TableCell>
                                            <TableCell>
                                                {seller.status === "SUSPENDED" ? (
                                                    <Button
                                                        size="sm"
                                                        className="h-9 px-3 sm:h-8"
                                                        disabled={isPending}
                                                        onClick={() =>
                                                            run(`status-${seller.id}`, () => setSellerStatusAction(seller.id, "ACTIVE"), "Seller activated")
                                                        }>
                                                        {busyKey === `status-${seller.id}` ? "Working..." : "Activate"}
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-9 px-3 text-destructive hover:text-destructive sm:h-8"
                                                        disabled={isPending}
                                                        onClick={() =>
                                                            run(`status-${seller.id}`, () => setSellerStatusAction(seller.id, "SUSPENDED"), "Seller suspended")
                                                        }>
                                                        {busyKey === `status-${seller.id}` ? "Working..." : "Suspend"}
                                                    </Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
