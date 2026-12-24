"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
        const res = await listCouponsAction();
        setLoading(false);
        if (!res.success) {
            setError(res.error);
            return;
        }
        setError(null);
        setCoupons(res.data);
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
        setSaving(true);
        const res = await createCouponAction({
            code: code.trim(),
            type,
            value: numValue,
            minOrder: minOrder ? Number(minOrder) : 0,
            usageLimit: usageLimit ? Number(usageLimit) : null,
            expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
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
                    <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Code (EID10)" aria-label="Coupon code" />
                    <select
                        value={type}
                        onChange={(e) => setType(e.target.value as CouponType)}
                        className="h-9 rounded-md border bg-transparent px-2 text-sm"
                        aria-label="Coupon type"
                    >
                        <option value="PERCENT">Percent (%)</option>
                        <option value="FIXED">Fixed amount</option>
                    </select>
                    <Input type="number" min="0" value={value} onChange={(e) => setValue(e.target.value)} placeholder={type === "PERCENT" ? "Value (%)" : "Value (amount)"} aria-label="Coupon value" />
                    <Input type="number" min="0" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} placeholder="Min order (optional)" aria-label="Minimum order" />
                    <Input type="number" min="1" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Usage limit (optional)" aria-label="Usage limit" />
                    <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} aria-label="Expiry date" />
                </div>
                <Button type="button" onClick={create} disabled={saving}>
                    {saving ? "Creating…" : "Create coupon"}
                </Button>

                {loading ? (
                    <p className="text-sm text-muted-foreground">Loading coupons…</p>
                ) : error ? (
                    <p className="text-sm text-destructive">{error}</p>
                ) : coupons.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No coupons yet.</p>
                ) : (
                    <ul className="divide-y">
                        {coupons.map((coupon) => (
                            <li key={coupon.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                                <strong>{coupon.code}</strong>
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
