"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    createCouponAction,
    deleteCouponAction,
    listCouponsAction,
    updateCouponAction,
} from "@/components/actions/coupon.action";
import type { Coupon, CouponType } from "@/service/coupon.service";

/** Admin dashboard-e boshanor coupon manage panel (list/create/delete/active toggle). */
export default function AdminCouponManager() {
    const [coupons, setCoupons] = useState<Coupon[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [code, setCode] = useState("");
    const [type, setType] = useState<CouponType>("PERCENT");
    const [value, setValue] = useState("");
    const [minOrder, setMinOrder] = useState("");
    const [usageLimit, setUsageLimit] = useState("");
    const [expiresAt, setExpiresAt] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await listCouponsAction();
            if (!res.success) {
                setError(res.error);
                return;
            }
            setError(null);
            setCoupons(res.data);
        } catch {
            setError("Coupons could not be loaded. Please try again.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const create = async () => {
        const numValue = Number(value);
        if (!code.trim() || !Number.isFinite(numValue) || numValue <= 0) {
            toast.error("Enter a code and a value greater than 0.");
            return;
        }
        if (type === "PERCENT" && numValue > 100) {
            toast.error("Percent value cannot exceed 100.");
            return;
        }
        if (
            (minOrder && (!Number.isFinite(Number(minOrder)) || Number(minOrder) < 0)) ||
            (usageLimit && (!Number.isInteger(Number(usageLimit)) || Number(usageLimit) < 1))
        ) {
            toast.error("Min order and usage limit must be valid numbers.");
            return;
        }
        setSaving(true);
        const res = await createCouponAction({
            code: code.trim(),
            type,
            value: numValue,
            minOrder: minOrder ? Number(minOrder) : 0,
            usageLimit: usageLimit ? Number(usageLimit) : null,
            expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
            isActive: true,
        });
        setSaving(false);
        if (!res.success) {
            toast.error(res.error);
            return;
        }
        toast.success(`Coupon ${res.data.code} created.`);
        setCode(""); setValue(""); setMinOrder(""); setUsageLimit(""); setExpiresAt("");
        load();
    };

    const toggleActive = async (coupon: Coupon) => {
        const res = await updateCouponAction(coupon.id, { isActive: !coupon.isActive });
        if (!res.success) return toast.error(res.error);
        load();
    };

    const remove = async (coupon: Coupon) => {
        if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
        const res = await deleteCouponAction(coupon.id);
        if (!res.success) return toast.error(res.error);
        toast.success(`Coupon ${coupon.code} deleted.`);
        load();
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Coupons</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
                <div className="grid gap-2 sm:grid-cols-3">
                    <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Code (EID10)" aria-label="Coupon code" className="h-11 text-base sm:h-9 sm:text-sm" />
                    <select
                        value={type}
                        onChange={(e) => setType(e.target.value as CouponType)}
                        className="h-11 rounded-md border border-input bg-transparent px-2 text-base sm:h-9 sm:text-sm"
                        aria-label="Coupon type"
                    >
                        <option value="PERCENT">Percent (%)</option>
                        <option value="FIXED">Fixed amount</option>
                    </select>
                    <Input type="number" min="0" value={value} onChange={(e) => setValue(e.target.value)} placeholder={type === "PERCENT" ? "Value (%)" : "Value (amount)"} aria-label="Coupon value" className="h-11 text-base sm:h-9 sm:text-sm" />
                    <Input type="number" min="0" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} placeholder="Min order (optional)" aria-label="Minimum order" className="h-11 text-base sm:h-9 sm:text-sm" />
                    <Input type="number" min="1" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Usage limit (optional)" aria-label="Usage limit" className="h-11 text-base sm:h-9 sm:text-sm" />
                    <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} aria-label="Expiry date" className="h-11 text-base sm:h-9 sm:text-sm" />
                </div>
                <Button type="button" onClick={create} disabled={saving}>
                    {saving ? "Creating…" : "Create coupon"}
                </Button>

                {loading ? (
                    <div className="flex flex-col gap-2" aria-label="Loading coupons">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-2/3" />
                    </div>
                ) : error ? (
                    <div className="flex flex-wrap items-center gap-3">
                        <p role="alert" className="text-sm break-words text-destructive">{error}</p>
                        <Button type="button" variant="outline" size="sm" className="h-9" onClick={load}>
                            Try again
                        </Button>
                    </div>
                ) : coupons.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No coupons yet.</p>
                ) : (
                    <ul className="divide-y">
                        {coupons.map((coupon) => (
                            <li key={coupon.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                                <strong className="break-all">{coupon.code}</strong>
                                <Badge variant="secondary">
                                    {coupon.type === "PERCENT" ? `${coupon.value}% off` : `${coupon.value} off`}
                                </Badge>
                                <span className="text-muted-foreground">
                                    min {String(coupon.minOrder)} · used {coupon.usedCount}
                                    {coupon.usageLimit ? `/${coupon.usageLimit}` : ""}
                                    {coupon.expiresAt ? ` · expires ${new Date(coupon.expiresAt).toLocaleDateString()}` : ""}
                                </span>
                                <span className="ml-auto flex gap-1">
                                    <Button type="button" variant="outline" size="sm" onClick={() => toggleActive(coupon)}>
                                        {coupon.isActive ? "Deactivate" : "Activate"}
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(coupon)} aria-label={`Delete ${coupon.code}`}>
                                        <Trash2 className="size-4 text-destructive" />
                                    </Button>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
