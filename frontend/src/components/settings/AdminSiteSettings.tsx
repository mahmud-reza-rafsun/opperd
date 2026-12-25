"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { RefreshCw, Store, TriangleAlert } from "lucide-react";

import {
    getSiteSettingsAction,
    updateSiteSettingsAction,
} from "@/components/actions/account.action";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

// Admin site settings: site name, contact, commission, delivery charge.
// Backend/env down thakle clear error + retry — fake success na.

export default function AdminSiteSettings() {
    const [form, setForm] = useState({
        siteName: "",
        contactEmail: "",
        contactPhone: "",
        commissionPercent: "",
        deliveryCharge: "",
    });
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        const res = await getSiteSettingsAction();
        if (!res.success) {
            setLoadError(res.error);
            setLoading(false);
            return;
        }
        setForm({
            siteName: res.data.siteName ?? "",
            contactEmail: res.data.contactEmail ?? "",
            contactPhone: res.data.contactPhone ?? "",
            commissionPercent: String(res.data.commissionPercent ?? ""),
            deliveryCharge: String(res.data.deliveryCharge ?? ""),
        });
        setLoading(false);
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    async function handleSave() {
        const siteName = form.siteName.trim();
        const contactEmail = form.contactEmail.trim();
        const commissionPercent = Number(form.commissionPercent);
        const deliveryCharge = Number(form.deliveryCharge);

        if (!siteName) return toast.error("Site name cannot be empty.");
        if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
            return toast.error("Contact email does not look like a valid email address.");
        }
        if (!Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 100) {
            return toast.error("Commission must be a number between 0 and 100.");
        }
        if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0) {
            return toast.error("Delivery charge must be 0 or more.");
        }

        setSaving(true);
        const res = await updateSiteSettingsAction({
            siteName,
            contactEmail,
            contactPhone: form.contactPhone.trim(),
            commissionPercent,
            deliveryCharge,
        });
        setSaving(false);
        if (!res.success) {
            toast.error(res.error);
            return;
        }
        if (res.data) {
            setForm({
                siteName: res.data.siteName ?? siteName,
                contactEmail: res.data.contactEmail ?? contactEmail,
                contactPhone: res.data.contactPhone ?? form.contactPhone.trim(),
                commissionPercent: String(res.data.commissionPercent ?? commissionPercent),
                deliveryCharge: String(res.data.deliveryCharge ?? deliveryCharge),
            });
        }
        toast.success("Site settings saved.");
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-9 sm:w-9">
                        <Store className="h-5 w-5" />
                    </span>
                    Site settings
                </CardTitle>
                <CardDescription>
                    Marketplace name, contact details, commission and delivery charge.
                </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
                {loading ? (
                    <>
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-2/3" />
                    </>
                ) : loadError ? (
                    <div className="grid gap-3">
                        <p className="flex items-start gap-2 text-sm break-words text-destructive">
                            <TriangleAlert className="h-4 w-4 shrink-0" />
                            {loadError}
                        </p>
                        <div>
                            <Button variant="outline" className="h-11 px-4 sm:h-9" onClick={() => void load()}>
                                <RefreshCw className="h-4 w-4" />
                                Try again
                            </Button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="site-name">Site name</Label>
                                <Input className="h-11 px-3 sm:h-9"
                                    id="site-name"
                                    value={form.siteName}
                                    onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                                    placeholder="Opperd"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="site-contact-email">Contact email</Label>
                                <Input className="h-11 px-3 sm:h-9"
                                    id="site-contact-email"
                                    type="email"
                                    value={form.contactEmail}
                                    onChange={(e) =>
                                        setForm({ ...form, contactEmail: e.target.value })
                                    }
                                    placeholder="support@opperd.com"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="site-contact-phone">Contact phone</Label>
                                <Input className="h-11 px-3 sm:h-9"
                                    id="site-contact-phone"
                                    type="tel"
                                    value={form.contactPhone}
                                    onChange={(e) =>
                                        setForm({ ...form, contactPhone: e.target.value })
                                    }
                                    placeholder="+880…"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="site-commission">Commission (%)</Label>
                                <Input className="h-11 px-3 sm:h-9"
                                    id="site-commission"
                                    type="number"
                                    min={0}
                                    max={100}
                                    step="0.1"
                                    value={form.commissionPercent}
                                    onChange={(e) =>
                                        setForm({ ...form, commissionPercent: e.target.value })
                                    }
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="site-delivery-charge">Delivery charge</Label>
                                <Input className="h-11 px-3 sm:h-9"
                                    id="site-delivery-charge"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={form.deliveryCharge}
                                    onChange={(e) =>
                                        setForm({ ...form, deliveryCharge: e.target.value })
                                    }
                                />
                            </div>
                        </div>
                        <div>
                            <Button onClick={() => void handleSave()} disabled={saving} className="h-11 w-full px-5 sm:h-9 sm:w-auto">
                                {saving ? "Saving…" : "Save site settings"}
                            </Button>
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
}
