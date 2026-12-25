"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgePercent, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { validateCouponAction } from "@/components/actions/coupon.action";
import type { AppliedCoupon } from "@/service/coupon.service";

interface Props {
    /** Checkout subtotal (discount chara) */
    subtotal: number;
    currency?: string;
    /** Apply/remove hole parent-ke janae; order payload-e couponCode pathate hobe */
    onChange?: (coupon: AppliedCoupon | null) => void;
}

/**
 * Checkout-e boshanor coupon box.
 * Discount hishab server-side (POST /coupons/validate); order create-er
 * somoy backend abar validate kore total theke discount kate.
 */
export default function CouponApply({ subtotal, currency = "BDT", onChange }: Props) {
    const [code, setCode] = useState("");
    const [applied, setApplied] = useState<AppliedCoupon | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Subtotal bodle gele purono discount hishab bhul hobe — remove kore dao
    useEffect(() => {
        if (applied && applied.subtotal !== subtotal) {
            setApplied(null);
            onChange?.(null);
            setError("Cart changed — please apply the coupon again.");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [subtotal]);

    const apply = async () => {
        if (!code.trim() || loading) return;
        setLoading(true);
        setError(null);
        try {
            const res = await validateCouponAction(code.trim(), subtotal);
            if (!res.success) {
                setApplied(null);
                onChange?.(null);
                setError(
                    res.status === 401
                        ? "Please log in to apply a coupon."
                        : res.error,
                );
                return;
            }
            setApplied(res.data);
            onChange?.(res.data);
        } catch {
            setApplied(null);
            onChange?.(null);
            setError("Coupon could not be checked. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const remove = () => {
        setApplied(null);
        setCode("");
        setError(null);
        onChange?.(null);
    };

    if (applied) {
        return (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-green-600/40 bg-green-50 px-3 py-2 text-sm dark:bg-green-950/30">
                <span className="flex min-w-0 items-center gap-2">
                    <BadgePercent className="size-4 shrink-0 text-green-700" />
                    <span className="min-w-0 break-words">
                        <strong className="break-all">{applied.code}</strong> applied — you save{" "}
                        {applied.discountAmount.toLocaleString()} {currency}
                    </span>
                </span>
                <Button type="button" variant="ghost" size="icon" className="shrink-0" onClick={remove} aria-label="Remove coupon">
                    <X className="size-4" />
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <div className="flex gap-2">
                <Input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), apply())}
                    placeholder="Coupon code (e.g. EID10)"
                    aria-label="Coupon code"
                    autoComplete="off"
                    className="h-11 min-w-0 text-base sm:text-sm"
                />
                <Button type="button" variant="outline" className="h-11 shrink-0 px-4" onClick={apply} disabled={loading || !code.trim()}>
                    {loading ? "Checking…" : "Apply"}
                </Button>
            </div>
            {error && (
                <p role="alert" className="text-sm break-words text-destructive">
                    {error}{" "}
                    {/log in/i.test(error) && (
                        <Link href="/login?redirect=/checkout" className="font-medium text-primary hover:underline">
                            Log in
                        </Link>
                    )}
                </p>
            )}
        </div>
    );
}
