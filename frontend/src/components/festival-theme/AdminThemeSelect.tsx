"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { setFestivalThemeAction } from "@/components/actions/coupon.action";
import { useFestivalTheme } from "@/components/festival-theme/FestivalThemeProvider";
import type { FestivalTheme } from "@/service/coupon.service";

const OPTIONS: { value: FestivalTheme; label: string; hint: string }[] = [
    { value: "NORMAL", label: "Normal", hint: "Blue theme, no banner" },
    { value: "EID", label: "Eid", hint: "Green + gold, Eid banner" },
    { value: "CHRISTMAS", label: "Christmas", hint: "Red + green, Christmas banner" },
    { value: "HALLOWEEN", label: "Halloween", hint: "Orange + dark, spooky banner" },
    { value: "BLACK_FRIDAY", label: "Black Friday", hint: "Black + yellow sale banner" },
    { value: "CYBER_MONDAY", label: "Cyber Monday", hint: "Blue + purple tech banner" },
    { value: "NEW_YEAR", label: "New Year", hint: "Violet + gold banner" },
    { value: "VALENTINES_DAY", label: "Valentine's Day", hint: "Rose red + pink banner" },
    { value: "EASTER", label: "Easter", hint: "Pastel green + yellow banner" },
    { value: "RAMADAN", label: "Ramadan", hint: "Deep teal + gold banner" },
    { value: "DIWALI", label: "Diwali", hint: "Marigold orange + gold banner" },
    { value: "BOXING_DAY", label: "Boxing Day", hint: "Blue + red sale banner" },
    { value: "MOTHERS_DAY", label: "Mother's Day", hint: "Pink banner" },
    { value: "SUMMER_SALE", label: "Summer Sale", hint: "Sky blue + sunny yellow banner" },
];

/**
 * Admin dashboard-e boshanor theme select.
 * Save backend-e persist hoy (PUT /site-settings/theme, admin only);
 * server/DB na thakle localStorage-e rekhe clear bole dey — fake success na.
 */
export default function AdminThemeSelect() {
    const { theme, setThemeLocal } = useFestivalTheme();
    const [selected, setSelected] = useState<FestivalTheme>(theme);
    const [bannerText, setBannerText] = useState("");
    const [saving, setSaving] = useState(false);

    // Provider theme server/localStorage theke async load kore — load
    // hole select-o current theme-e sync hobe, na hole NORMAL dekhiye
    // bhul kore overwrite hoye jete pare.
    useEffect(() => {
        setSelected(theme);
    }, [theme]);

    const save = async () => {
        setSaving(true);
        const res = await setFestivalThemeAction(selected, bannerText.trim() || null);
        setSaving(false);
        // Jekhanei save hok, ei browser-e sathe sathe theme dekhabe
        setThemeLocal(selected, bannerText.trim() || null);
        if (res.success) {
            toast.success("Festival theme saved for the whole site.");
        } else {
            toast.warning(
                `Theme applied on this browser only — server save failed: ${res.error}`,
            );
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Festival theme</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-3">
                    {OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => setSelected(option.value)}
                            className={`rounded-lg border p-3 text-left text-sm transition ${
                                selected === option.value
                                    ? "border-primary ring-2 ring-primary/40"
                                    : "hover:border-muted-foreground/50"
                            }`}
                            aria-pressed={selected === option.value}
                        >
                            <span className="font-semibold">{option.label}</span>
                            <span className="block text-muted-foreground">{option.hint}</span>
                        </button>
                    ))}
                </div>
                <Input
                    value={bannerText}
                    onChange={(e) => setBannerText(e.target.value)}
                    placeholder="Custom banner text (optional)"
                    aria-label="Custom banner text"
                />
                <Button type="button" onClick={save} disabled={saving}>
                    {saving ? "Saving…" : "Save theme"}
                </Button>
                <p className="text-xs text-muted-foreground">
                    Current theme: {theme}. Saving applies it site-wide for all visitors.
                </p>
            </CardContent>
        </Card>
    );
}
