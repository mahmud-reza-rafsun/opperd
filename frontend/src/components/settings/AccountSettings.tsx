"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
    BadgeCheck,
    Bell,
    Camera,
    Eye,
    EyeOff,
    Globe,
    Lock,
    LogOut,
    Palette,
    RefreshCw,
    Trash2,
    TriangleAlert,
    User,
} from "lucide-react";

import {
    changePasswordAction,
    deactivateAccountAction,
    deleteAccountAction,
    getAccountSettingsAction,
    logoutAllDevicesAction,
    updatePreferencesAction,
    updateProfileAction,
    uploadAvatarAction,
} from "@/components/actions/account.action";
import type {
    AccountSettings as AccountSettingsData,
    Appearance,
    UpdatePreferencesPayload,
} from "@/service/account.service";
import { LANGUAGES } from "@/lib/i18n-data";
import { useLanguage } from "@/hooks/useLanguage";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

// Instagram-dhacher account settings: ek page-e section card.
// Toggle bodlalei instant save (optimistic + fail hole rollback + toast).
// Backend/env down thakle clear error + retry — fake success na.

const BIO_MAX = 160;
const USERNAME_RE = /^[a-z0-9._]{3,30}$/;

function SectionCard({
    icon,
    title,
    description,
    children,
    destructive = false,
}: {
    icon: React.ReactNode;
    title: string;
    description?: string;
    children: React.ReactNode;
    destructive?: boolean;
}) {
    return (
        <Card className={destructive ? "border-destructive/40" : undefined}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <span
                        className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                            destructive
                                ? "bg-destructive/10 text-destructive"
                                : "bg-primary/10 text-primary"
                        }`}
                    >
                        {icon}
                    </span>
                    {title}
                </CardTitle>
                {description ? <CardDescription>{description}</CardDescription> : null}
            </CardHeader>
            <CardContent className="grid gap-4">{children}</CardContent>
        </Card>
    );
}

function ToggleRow({
    label,
    description,
    checked,
    disabled,
    onCheckedChange,
}: {
    label: string;
    description?: string;
    checked: boolean;
    disabled?: boolean;
    onCheckedChange: (next: boolean) => void;
}) {
    return (
        <div className="flex min-h-11 items-center justify-between gap-4">
            <div className="min-w-0">
                <p className="text-sm font-medium">{label}</p>
                {description ? (
                    <p className="text-sm text-muted-foreground">{description}</p>
                ) : null}
            </div>
            <Switch
                checked={checked}
                disabled={disabled}
                onCheckedChange={onCheckedChange}
                aria-label={label}
            />
        </div>
    );
}

function SettingsSkeleton() {
    return (
        <div className="grid gap-4 sm:gap-6" aria-label="Loading settings">
            {[0, 1, 2, 3].map((i) => (
                <Card key={i}>
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Skeleton className="h-9 w-9 rounded-lg" />
                            <Skeleton className="h-5 w-40" />
                        </div>
                        <Skeleton className="h-4 w-64 max-w-full" />
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <div className="flex items-center gap-4">
                            <Skeleton className="h-20 w-20 rounded-full" />
                            <div className="grid gap-2">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-9 w-28" />
                            </div>
                        </div>
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

export default function AccountSettings() {
    const router = useRouter();
    const { setTheme } = useTheme();

    const [data, setData] = useState<AccountSettingsData | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    // Profile form
    const [form, setForm] = useState({
        name: "",
        username: "",
        bio: "",
        phone: "",
        countryName: "",
        state: "",
        city: "",
        address: "",
        postalCode: "",
    });
    const [savingProfile, setSavingProfile] = useState(false);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [avatarBusy, setAvatarBusy] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Security
    const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
    const [showPasswords, setShowPasswords] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    // Danger zone dialogs
    const [dialog, setDialog] = useState<"logoutAll" | "deactivate" | "delete" | null>(null);
    const [dangerPassword, setDangerPassword] = useState("");
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [dangerBusy, setDangerBusy] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        const res = await getAccountSettingsAction();
        if (!res.success) {
            setLoadError(res.error);
            setLoading(false);
            return;
        }
        setData(res.data);
        setForm({
            name: res.data.name ?? "",
            username: res.data.username ?? "",
            bio: res.data.bio ?? "",
            phone: res.data.phone ?? "",
            countryName: res.data.countryName ?? "",
            state: res.data.state ?? "",
            city: res.data.city ?? "",
            address: res.data.address ?? "",
            postalCode: res.data.postalCode ?? "",
        });
        setLoading(false);
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    if (loading) return <SettingsSkeleton />;

    if (loadError || !data) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                            <TriangleAlert className="h-5 w-5" />
                        </span>
                        Settings could not be loaded
                    </CardTitle>
                    <CardDescription>{loadError || "Something went wrong."}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button onClick={() => void load()} variant="outline" className="h-11 px-4 sm:h-9">
                        <RefreshCw className="h-4 w-4" />
                        Try again
                    </Button>
                </CardContent>
            </Card>
        );
    }

    const isGoogleAccount = (data.authProvider ?? "").toLowerCase().includes("google");
    const isCredentialAccount =
        !data.authProvider || /credential|email|password/i.test(data.authProvider);
    const initials = (data.name || data.email || "?")
        .split(/\s+/)
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    // Preference instant save: optimistic update, fail hole rollback.
    async function savePreference(
        patch: UpdatePreferencesPayload,
        apply: (prev: AccountSettingsData) => AccountSettingsData,
    ) {
        const previous = data;
        setData((prev) => (prev ? apply(prev) : prev));
        const res = await updatePreferencesAction(patch);
        if (!res.success) {
            setData(previous);
            toast.error(res.error);
            return false;
        }
        if (res.data) setData(res.data);
        return true;
    }

    async function handleAvatarChange(file: File) {
        setAvatarBusy(true);
        const previewUrl = URL.createObjectURL(file);
        setAvatarPreview(previewUrl);
        try {
            const formData = new FormData();
            formData.append("file", file);
            const uploaded = await uploadAvatarAction(formData);
            if (!uploaded.success) {
                toast.error(uploaded.error);
                setAvatarPreview(null);
                return;
            }
            const saved = await updateProfileAction({ image: uploaded.url });
            if (!saved.success) {
                toast.error(saved.error);
                setAvatarPreview(null);
                return;
            }
            if (saved.data) setData(saved.data);
            setAvatarPreview(null);
            toast.success("Profile photo updated.");
        } finally {
            URL.revokeObjectURL(previewUrl);
            setAvatarBusy(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    }

    async function handleAvatarRemove() {
        setAvatarBusy(true);
        const saved = await updateProfileAction({ image: null });
        setAvatarBusy(false);
        if (!saved.success) {
            toast.error(saved.error);
            return;
        }
        if (saved.data) setData(saved.data);
        else setData((prev) => (prev ? { ...prev, image: null } : prev));
        toast.success("Profile photo removed.");
    }

    async function handleProfileSave() {
        const username = form.username.trim().toLowerCase();
        if (username && !USERNAME_RE.test(username)) {
            toast.error("Username must be 3–30 characters: lowercase letters, numbers, dots or underscores.");
            return;
        }
        setSavingProfile(true);
        const res = await updateProfileAction({
            name: form.name.trim(),
            ...(username ? { username } : {}),
            bio: form.bio.trim(),
            phone: form.phone.trim(),
            countryName: form.countryName.trim(),
            state: form.state.trim(),
            city: form.city.trim(),
            address: form.address.trim(),
            postalCode: form.postalCode.trim(),
        });
        setSavingProfile(false);
        if (!res.success) {
            // Username taken hole backend error tai toast hobe.
            toast.error(res.error);
            return;
        }
        if (res.data) setData(res.data);
        toast.success("Profile saved.");
        router.refresh();
    }

    async function handleAppearance(next: Appearance) {
        const previous = data!.appearance;
        setTheme(next.toLowerCase());
        const ok = await savePreference({ appearance: next }, (prev) => ({
            ...prev,
            appearance: next,
        }));
        if (!ok) setTheme(previous.toLowerCase());
        else toast.success("Appearance updated.");
    }

    async function handlePasswordChange() {
        if (passwords.next.length < 8) {
            toast.error("New password must be at least 8 characters.");
            return;
        }
        if (passwords.next !== passwords.confirm) {
            toast.error("New password and confirmation do not match.");
            return;
        }
        setSavingPassword(true);
        const res = await changePasswordAction(passwords.current, passwords.next);
        setSavingPassword(false);
        if (!res.success) {
            toast.error(res.error);
            return;
        }
        setPasswords({ current: "", next: "", confirm: "" });
        toast.success("Password changed.");
    }

    function closeDialog() {
        setDialog(null);
        setDangerPassword("");
        setDeleteConfirmText("");
    }

    async function handleDangerAction() {
        setDangerBusy(true);
        try {
            if (dialog === "logoutAll") {
                const res = await logoutAllDevicesAction();
                if (!res.success) return toast.error(res.error);
                toast.success("Logged out from all devices.");
            } else if (dialog === "deactivate") {
                const res = await deactivateAccountAction(
                    isCredentialAccount ? dangerPassword : undefined,
                );
                if (!res.success) return toast.error(res.error);
                toast.success("Your account has been deactivated.");
            } else if (dialog === "delete") {
                const res = await deleteAccountAction(
                    isCredentialAccount ? dangerPassword : undefined,
                );
                if (!res.success) return toast.error(res.error);
                toast.success("Your account has been deleted.");
            }
            closeDialog();
            router.push("/login");
            router.refresh();
        } finally {
            setDangerBusy(false);
        }
    }

    const deleteReady =
        deleteConfirmText === "DELETE" &&
        (!isCredentialAccount || dangerPassword.length > 0);
    const deactivateReady = !isCredentialAccount || dangerPassword.length > 0;

    return (
        <div className="grid gap-4 sm:gap-6">
            {data.deactivatedAt ? (
                <Card className="border-destructive/40">
                    <CardContent className="flex items-center gap-3 py-4 text-sm">
                        <TriangleAlert className="h-5 w-5 shrink-0 text-destructive" />
                        <p>
                            This account is deactivated. Your profile is hidden until you
                            reactivate it.
                        </p>
                    </CardContent>
                </Card>
            ) : null}

            {/* ---- Edit profile ---- */}
            <SectionCard
                icon={<User className="h-5 w-5" />}
                title="Edit profile"
                description="This is how you appear on Opperd."
            >
                <div className="flex flex-wrap items-center gap-4">
                    <div className="relative shrink-0 rounded-full bg-gradient-to-tr from-blue-700 via-blue-500 to-sky-300 p-[3px]">
                        <Avatar className="h-20 w-20 ring-4 ring-background">
                            <AvatarImage
                                src={avatarPreview || data.image || undefined}
                                alt={data.name || "Profile photo"}
                            />
                            <AvatarFallback className="text-xl">{initials}</AvatarFallback>
                        </Avatar>
                        <button
                            type="button"
                            aria-label="Change profile photo"
                            disabled={avatarBusy}
                            onClick={() => fileInputRef.current?.click()}
                            className="absolute -right-1 -bottom-1 flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-background text-foreground shadow-sm transition hover:bg-muted disabled:opacity-50 sm:h-8 sm:w-8"
                        >
                            <Camera className="h-3.5 w-3.5" />
                        </button>
                    </div>
                    <div className="grid gap-1">
                        <p className="text-sm font-medium break-all">
                            {data.username ? `@${data.username}` : data.name || data.email}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-10 px-3 sm:h-8"
                                disabled={avatarBusy}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                {avatarBusy ? "Uploading…" : "Change photo"}
                            </Button>
                            {data.image ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-10 px-3 text-destructive hover:text-destructive sm:h-8"
                                    disabled={avatarBusy}
                                    onClick={() => void handleAvatarRemove()}
                                >
                                    Remove
                                </Button>
                            ) : null}
                        </div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleAvatarChange(file);
                            }}
                        />
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                        <Label htmlFor="settings-name">Name</Label>
                        <Input className="h-11 px-3 sm:h-9"
                            id="settings-name"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder="Your display name"
                            autoComplete="name"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="settings-username">Username</Label>
                        <Input className="h-11 px-3 sm:h-9"
                            id="settings-username"
                            value={form.username}
                            onChange={(e) =>
                                setForm({ ...form, username: e.target.value.toLowerCase() })
                            }
                            placeholder="username"
                            autoComplete="username"
                            aria-describedby="settings-username-hint"
                        />
                        <p id="settings-username-hint" className="text-xs text-muted-foreground">
                            3–30 characters: lowercase letters, numbers, dots or underscores.
                        </p>
                    </div>
                </div>

                <div className="grid gap-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="settings-bio">Bio</Label>
                        <span className="text-xs text-muted-foreground">
                            {form.bio.length}/{BIO_MAX}
                        </span>
                    </div>
                    <Textarea className="min-h-24 px-3 py-2.5"
                        id="settings-bio"
                        value={form.bio}
                        maxLength={BIO_MAX}
                        onChange={(e) => setForm({ ...form, bio: e.target.value })}
                        placeholder="Tell people a little about yourself"
                        rows={3}
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                        <Label htmlFor="settings-email">Email</Label>
                        <div className="flex items-center gap-2">
                            <Input
                                id="settings-email"
                                value={data.email}
                                readOnly
                                disabled
                                className="h-11 min-w-0 px-3 sm:h-9"
                            />
                            {data.emailVerified ? (
                                <Badge variant="secondary" className="shrink-0 gap-1">
                                    <BadgeCheck className="h-3.5 w-3.5" />
                                    Verified
                                </Badge>
                            ) : (
                                <Badge variant="outline" className="shrink-0">
                                    Not verified
                                </Badge>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Email cannot be changed here.
                        </p>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="settings-phone">Phone</Label>
                        <Input className="h-11 px-3 sm:h-9"
                            id="settings-phone"
                            type="tel"
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            placeholder="+880…"
                            autoComplete="tel"
                        />
                    </div>
                </div>

                <Separator />

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                        <Label htmlFor="settings-country">Country</Label>
                        <Input className="h-11 px-3 sm:h-9"
                            id="settings-country"
                            value={form.countryName}
                            onChange={(e) => setForm({ ...form, countryName: e.target.value })}
                            autoComplete="country-name"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="settings-state">State / Division</Label>
                        <Input className="h-11 px-3 sm:h-9"
                            id="settings-state"
                            value={form.state}
                            onChange={(e) => setForm({ ...form, state: e.target.value })}
                            autoComplete="address-level1"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="settings-city">City</Label>
                        <Input className="h-11 px-3 sm:h-9"
                            id="settings-city"
                            value={form.city}
                            onChange={(e) => setForm({ ...form, city: e.target.value })}
                            autoComplete="address-level2"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="settings-postal">Postal code</Label>
                        <Input className="h-11 px-3 sm:h-9"
                            id="settings-postal"
                            value={form.postalCode}
                            onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                            autoComplete="postal-code"
                        />
                    </div>
                    <div className="grid gap-2 sm:col-span-2">
                        <Label htmlFor="settings-address">Address</Label>
                        <Input className="h-11 px-3 sm:h-9"
                            id="settings-address"
                            value={form.address}
                            onChange={(e) => setForm({ ...form, address: e.target.value })}
                            placeholder="House, road, area"
                            autoComplete="street-address"
                        />
                    </div>
                </div>

                <div>
                    <Button onClick={() => void handleProfileSave()} disabled={savingProfile} className="h-11 w-full px-5 sm:h-9 sm:w-auto">
                        {savingProfile ? "Saving…" : "Save profile"}
                    </Button>
                </div>
            </SectionCard>

            {/* ---- Privacy ---- */}
            <SectionCard
                icon={<Eye className="h-5 w-5" />}
                title="Privacy"
                description="Control who can see your profile and contact details."
            >
                <ToggleRow
                    label="Private profile"
                    description={
                        data.profileVisibility === "PRIVATE"
                            ? "Only you can see your profile details."
                            : "Anyone can see your profile."
                    }
                    checked={data.profileVisibility === "PRIVATE"}
                    onCheckedChange={(next) =>
                        void savePreference(
                            { profileVisibility: next ? "PRIVATE" : "PUBLIC" },
                            (prev) => ({
                                ...prev,
                                profileVisibility: next ? "PRIVATE" : "PUBLIC",
                            }),
                        )
                    }
                />
                <Separator />
                <ToggleRow
                    label="Show email"
                    description="Show your email address on your public profile."
                    checked={data.showEmail}
                    onCheckedChange={(next) =>
                        void savePreference({ showEmail: next }, (prev) => ({
                            ...prev,
                            showEmail: next,
                        }))
                    }
                />
                <Separator />
                <ToggleRow
                    label="Show phone"
                    description="Show your phone number on your public profile."
                    checked={data.showPhone}
                    onCheckedChange={(next) =>
                        void savePreference({ showPhone: next }, (prev) => ({
                            ...prev,
                            showPhone: next,
                        }))
                    }
                />
            </SectionCard>

            {/* ---- Notifications ---- */}
            <SectionCard
                icon={<Bell className="h-5 w-5" />}
                title="Notifications"
                description="Choose what Opperd sends you. Changes save instantly."
            >
                <ToggleRow
                    label="Email notifications"
                    description="Important account and activity emails."
                    checked={data.notifyEmail}
                    onCheckedChange={(next) =>
                        void savePreference({ notifyEmail: next }, (prev) => ({
                            ...prev,
                            notifyEmail: next,
                        }))
                    }
                />
                <Separator />
                <ToggleRow
                    label="Order updates"
                    description="Order confirmations, shipping and delivery updates."
                    checked={data.notifyOrderUpdates}
                    onCheckedChange={(next) =>
                        void savePreference({ notifyOrderUpdates: next }, (prev) => ({
                            ...prev,
                            notifyOrderUpdates: next,
                        }))
                    }
                />
                <Separator />
                <ToggleRow
                    label="Promotions"
                    description="Offers, coupons and festival sales."
                    checked={data.notifyPromotions}
                    onCheckedChange={(next) =>
                        void savePreference({ notifyPromotions: next }, (prev) => ({
                            ...prev,
                            notifyPromotions: next,
                        }))
                    }
                />
                <Separator />
                <ToggleRow
                    label="Messages"
                    description="When a buyer or seller messages you."
                    checked={data.notifyMessages}
                    onCheckedChange={(next) =>
                        void savePreference({ notifyMessages: next }, (prev) => ({
                            ...prev,
                            notifyMessages: next,
                        }))
                    }
                />
            </SectionCard>

            {/* ---- Appearance & language ---- */}
            <SectionCard
                icon={<Palette className="h-5 w-5" />}
                title="Appearance"
                description="Theme applies right away and is saved to your account."
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                        <Label htmlFor="settings-appearance">Theme</Label>
                        <Select
                            value={data.appearance}
                            onValueChange={(value) => void handleAppearance(value as Appearance)}
                        >
                            <SelectTrigger id="settings-appearance" className="h-11 w-full px-3 sm:h-9">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="SYSTEM">System</SelectItem>
                                <SelectItem value="LIGHT">Light</SelectItem>
                                <SelectItem value="DARK">Dark</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="settings-language" className="flex items-center gap-1.5">
                            <Globe className="h-3.5 w-3.5" />
                            Language
                        </Label>
                        <Select
                            value={data.language || "en"}
                            onValueChange={(value) => {
                                // Age account-e save, tarpor setCode page
                                // auto-reload korbe notun language-e.
                                void savePreference({ language: value }, (prev) => ({
                                    ...prev,
                                    language: value,
                                })).then(() => {
                                    useLanguage.getState().setCode(value);
                                });
                            }}
                        >
                            <SelectTrigger id="settings-language" className="h-11 w-full px-3 sm:h-9">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="max-h-72">
                                {LANGUAGES.map((lang) => (
                                    <SelectItem key={lang.code} value={lang.code}>
                                        {lang.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </SectionCard>

            {/* ---- Security ---- */}
            <SectionCard
                icon={<Lock className="h-5 w-5" />}
                title="Security"
                description="Password and signed-in devices."
            >
                {isGoogleAccount ? (
                    <p className="rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">
                        You sign in with Google, so there is no Opperd password to change.
                        Manage your password in your Google account.
                    </p>
                ) : (
                    <>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="grid gap-2">
                                <Label htmlFor="settings-current-password">Current password</Label>
                                <Input className="h-11 px-3 sm:h-9"
                                    id="settings-current-password"
                                    type={showPasswords ? "text" : "password"}
                                    value={passwords.current}
                                    onChange={(e) =>
                                        setPasswords({ ...passwords, current: e.target.value })
                                    }
                                    autoComplete="current-password"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="settings-new-password">New password</Label>
                                <Input className="h-11 px-3 sm:h-9"
                                    id="settings-new-password"
                                    type={showPasswords ? "text" : "password"}
                                    value={passwords.next}
                                    onChange={(e) =>
                                        setPasswords({ ...passwords, next: e.target.value })
                                    }
                                    autoComplete="new-password"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="settings-confirm-password">Confirm new password</Label>
                                <Input className="h-11 px-3 sm:h-9"
                                    id="settings-confirm-password"
                                    type={showPasswords ? "text" : "password"}
                                    value={passwords.confirm}
                                    onChange={(e) =>
                                        setPasswords({ ...passwords, confirm: e.target.value })
                                    }
                                    autoComplete="new-password"
                                />
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                className="h-11 px-5 sm:h-9"
                                onClick={() => void handlePasswordChange()}
                                disabled={
                                    savingPassword ||
                                    !passwords.current ||
                                    !passwords.next ||
                                    !passwords.confirm
                                }
                            >
                                {savingPassword ? "Changing…" : "Change password"}
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-10 px-3 sm:h-8"
                                onClick={() => setShowPasswords((prev) => !prev)}
                            >
                                {showPasswords ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                                {showPasswords ? "Hide" : "Show"} passwords
                            </Button>
                        </div>
                    </>
                )}

                <Separator />

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-sm font-medium">Log out from all devices</p>
                        <p className="text-sm text-muted-foreground">
                            Ends every signed-in session, including this one.
                        </p>
                    </div>
                    <Button variant="outline" className="h-11 px-4 sm:h-9" onClick={() => setDialog("logoutAll")}>
                        <LogOut className="h-4 w-4" />
                        Log out everywhere
                    </Button>
                </div>
            </SectionCard>

            {/* ---- Danger zone ---- */}
            <SectionCard
                icon={<TriangleAlert className="h-5 w-5" />}
                title="Danger zone"
                description="Deactivate temporarily, or delete your account permanently."
                destructive
            >
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-sm font-medium">Deactivate account</p>
                        <p className="text-sm text-muted-foreground">
                            Hide your profile and listings until you sign in again.
                        </p>
                    </div>
                    <Button variant="outline" className="h-11 px-4 sm:h-9" onClick={() => setDialog("deactivate")}>
                        Deactivate
                    </Button>
                </div>
                <Separator />
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-sm font-medium">Delete account</p>
                        <p className="text-sm text-muted-foreground">
                            Permanently delete your account and data. This cannot be undone.
                        </p>
                    </div>
                    <Button variant="destructive" className="h-11 px-4 sm:h-9" onClick={() => setDialog("delete")}>
                        <Trash2 className="h-4 w-4" />
                        Delete account
                    </Button>
                </div>
            </SectionCard>

            {/* ---- Confirm dialogs ---- */}
            <AlertDialog
                open={dialog !== null}
                onOpenChange={(open) => {
                    if (!open && !dangerBusy) closeDialog();
                }}
            >
                <AlertDialogContent className="top-1/2 max-h-[92vh] w-[calc(100vw-2rem)] overflow-y-auto">
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {dialog === "logoutAll"
                                ? "Log out from all devices?"
                                : dialog === "deactivate"
                                  ? "Deactivate your account?"
                                  : "Delete your account permanently?"}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {dialog === "logoutAll"
                                ? "Every signed-in session will end, including this one. You will need to sign in again."
                                : dialog === "deactivate"
                                  ? "Your profile and listings will be hidden. Sign in again any time to reactivate."
                                  : "This permanently deletes your account and data. This cannot be undone."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    {dialog === "delete" ? (
                        <div className="grid gap-2">
                            <Label htmlFor="settings-delete-confirm">
                                Type <span className="font-medium">DELETE</span> to confirm
                            </Label>
                            <Input className="h-11 px-3 sm:h-9"
                                id="settings-delete-confirm"
                                value={deleteConfirmText}
                                onChange={(e) => setDeleteConfirmText(e.target.value)}
                                placeholder="DELETE"
                                autoComplete="off"
                            />
                        </div>
                    ) : null}

                    {dialog !== "logoutAll" && isCredentialAccount ? (
                        <div className="grid gap-2">
                            <Label htmlFor="settings-danger-password">Your password</Label>
                            <Input className="h-11 px-3 sm:h-9"
                                id="settings-danger-password"
                                type="password"
                                value={dangerPassword}
                                onChange={(e) => setDangerPassword(e.target.value)}
                                autoComplete="current-password"
                            />
                        </div>
                    ) : null}

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={dangerBusy} className="h-11 px-4 sm:h-9">Cancel</AlertDialogCancel>
                        <Button
                            className="h-11 px-4 sm:h-9"
                            variant={dialog === "logoutAll" ? "default" : "destructive"}
                            disabled={
                                dangerBusy ||
                                (dialog === "delete" && !deleteReady) ||
                                (dialog === "deactivate" && !deactivateReady)
                            }
                            onClick={() => void handleDangerAction()}
                        >
                            {dangerBusy
                                ? "Working…"
                                : dialog === "logoutAll"
                                  ? "Log out everywhere"
                                  : dialog === "deactivate"
                                    ? "Deactivate"
                                    : "Delete permanently"}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
