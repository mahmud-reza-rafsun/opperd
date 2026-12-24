"use client";

import { useEffect, useState } from "react";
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
        if (!code.trim()) return;
        setLoading(true);
        setError(null);
        const res = await validateCouponAction(code.trim(), subtotal);
        setLoading(false);
        if (!res.success) {
            setApplied(null);
            onChange?.(null);
            setError(res.error);
            return;
        }
        setApplied(res.data);
        onChange?.(res.data);
    };

    const remove = () => {
        setApplied(null);
        setCode("");
        setError(null);
        onChange?.(null);
    };

    if (applied) {
        return (
            <div className="flex items-center justify-between rounded-lg border border-green-600/40 bg-green-50 px-3 py-2 text-sm dark:bg-green-950/30">
                <span className="flex items-center gap-2">
                    <BadgePercent className="size-4 text-green-700" />
                    <span>
                        <strong>{applied.code}</strong> applied — you save{" "}
                        {applied.discountAmount.toLocaleString()} {currency}
                    </span>
                </span>
                <Button type="button" variant="ghost" size="icon" onClick={remove} aria-label="Remove coupon">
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
                />
                <Button type="button" variant="outline" onClick={apply} disabled={loading || !code.trim()}>
                    {loading ? "Checking…" : "Apply"}
                </Button>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
    );
}
