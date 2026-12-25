"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { requestSellerPayoutAction } from "@/components/actions/seller.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMoney } from "@/types/order.type";
import { useCurrencyVersion } from '@/lib/currency';

// Payout request: amount available balance-er beshi hote parbe na.
export default function PayoutRequestForm({ availableBalance }: { availableBalance: number }) {
    useCurrencyVersion();
    const router = useRouter();
    const [amount, setAmount] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (busy) return;
        const value = Number(amount);
        if (!amount || !Number.isFinite(value) || value <= 0) {
            setError("Please enter a payout amount greater than 0.");
            return;
        }
        if (value > availableBalance) {
            setError(`Amount is more than your available balance (${formatMoney(availableBalance)}).`);
            return;
        }
        setError("");
        setBusy(true);
        try {
            const result = await requestSellerPayoutAction(value);
            if (!result.success) {
                setError(result.error);
                toast.error(result.error);
                return;
            }
            toast.success("Payout request sent. Admin will review it soon.");
            setAmount("");
            router.refresh();
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
                Available balance:{" "}
                <span className="font-medium text-foreground">{formatMoney(availableBalance)}</span>
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="grid flex-1 gap-2">
                    <Label htmlFor="payout-amount">Payout Amount (৳)</Label>
                    <Input
                        id="payout-amount"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="e.g. 1000"
                        className="h-11 px-4"
                        disabled={busy || availableBalance <= 0}
                    />
                </div>
                <Button
                    type="submit"
                    disabled={busy || availableBalance <= 0}
                    className="h-11 px-6">
                    {busy ? "Sending..." : "Request Payout"}
                </Button>
            </div>
            {availableBalance <= 0 && (
                <p className="text-sm text-muted-foreground">
                    No available balance yet. Earnings become available after your sold orders are completed.
                </p>
            )}
            {error && (
                <p role="alert" className="text-sm break-words text-destructive">
                    {error}
                </p>
            )}
        </form>
    );
}
