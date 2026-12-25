"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import DocumentUpload from "@/components/seller/DocumentUpload";
import {
    createSellerAction,
    updateSellerAction,
    uploadSellerDocumentAction,
} from "@/components/actions/seller.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    emptySellerFormValues,
    sellerFormValuesFromProfile,
    sellerPayloadFromValues,
    validateSellerForm,
    type PayoutMethod,
    type SellerFormValues,
    type SellerProfile,
} from "@/types/seller.type";

// Seller setup (profile nai) + shop/payout edit — ek-i form.
// NID diye account; Verified Seller hote trade license lagbe,
// ekhon ba pore ei settings form thekei upload kora jabe.
export default function SellerProfileForm({
    mode,
    profile,
}: {
    mode: "create" | "edit";
    profile?: SellerProfile;
}) {
    const router = useRouter();
    const [values, setValues] = useState<SellerFormValues>(
        profile ? sellerFormValuesFromProfile(profile) : emptySellerFormValues,
    );
    const [nidCardFile, setNidCardFile] = useState<File | null>(null);
    const [tradeLicenseFile, setTradeLicenseFile] = useState<File | null>(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const setField = (field: keyof SellerFormValues, value: string) =>
        setValues((current) => ({ ...current, [field]: value }));

    const uploadDocument = async (file: File): Promise<string> => {
        const formData = new FormData();
        formData.append("file", file);
        const upload = await uploadSellerDocumentAction(formData);
        if (!upload.success) throw new Error(upload.error);
        return upload.url;
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (busy) return;
        const validationError = validateSellerForm(values, {
            nidCardFile,
            hasNidCard: Boolean(profile?.nidCardUrl),
            tradeLicenseFile,
            hasTradeLicenseDoc: Boolean(profile?.tradeLicenseDocUrl),
        });
        if (validationError) {
            setError(validationError);
            return;
        }
        setError("");
        setBusy(true);
        try {
            // Age document upload (media upload pattern), tarpor profile save.
            const nidCardUrl = nidCardFile ? await uploadDocument(nidCardFile) : undefined;
            const tradeLicenseDocUrl = tradeLicenseFile
                ? await uploadDocument(tradeLicenseFile)
                : undefined;
            const payload = sellerPayloadFromValues(values, { nidCardUrl, tradeLicenseDocUrl });

            const result =
                mode === "create"
                    ? await createSellerAction(payload)
                    : await updateSellerAction(payload);
            if (!result.success) {
                setError(result.error);
                toast.error(result.error);
                return;
            }

            toast.success(
                mode === "create"
                    ? values.tradeLicenseNumber.trim()
                        ? "Your seller account is ready! KYC is pending verification."
                        : "Your seller account is ready! Upload your trade license from seller settings to become a Verified Seller."
                    : "Shop details updated.",
            );
            setNidCardFile(null);
            setTradeLicenseFile(null);
            router.refresh();
        } catch (err) {
            const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
            setError(message);
            toast.error(message);
        } finally {
            setBusy(false);
        }
    };

    const textField = (
        id: keyof SellerFormValues,
        label: string,
        placeholder: string,
        type = "text",
    ) => (
        <div className="grid min-w-0 gap-2">
            <Label htmlFor={`${mode}-${id}`}>{label}</Label>
            <Input
                id={`${mode}-${id}`}
                type={type}
                value={values[id]}
                onChange={(e) => setField(id, e.target.value)}
                placeholder={placeholder}
                className="h-11 px-4"
                disabled={busy}
            />
        </div>
    );

    return (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            {error && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm break-words text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                    {error}
                </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {textField("shopName", "Shop Name", "Enter your shop name")}
                {textField("phone", "Phone", "Enter your phone number", "tel")}
            </div>

            <div className="grid gap-2">
                <Label htmlFor={`${mode}-payoutMethod`}>Payout Method</Label>
                <Select
                    value={values.payoutMethod}
                    onValueChange={(value) =>
                        setValues((current) => ({ ...current, payoutMethod: value as PayoutMethod }))
                    }
                    disabled={busy}>
                    <SelectTrigger id={`${mode}-payoutMethod`} className="min-h-11 w-full px-4">
                        <SelectValue placeholder="Select payout method" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="BKASH">bKash</SelectItem>
                        <SelectItem value="BANK">Bank</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {values.payoutMethod === "BKASH" ? (
                textField("bkashNumber", "bKash Number", "Enter your bKash number", "tel")
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {textField("bankName", "Bank Name", "Enter your bank name")}
                    {textField("bankAccountName", "Bank Account Name", "Enter the account holder name")}
                    {textField("bankAccountNumber", "Bank Account Number", "Enter the account number")}
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {textField("address", "Address", "Enter your shop address")}
                {textField("city", "City", "Enter your city")}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {textField("nidNumber", "NID Number *", "Enter your NID number")}
                <DocumentUpload
                    id={`${mode}-nidCard`}
                    label="NID Card Image"
                    required={!profile?.nidCardUrl}
                    file={nidCardFile}
                    onChange={setNidCardFile}
                    existingUrl={profile?.nidCardUrl}
                    disabled={busy}
                    hint="Required for seller verification (KYC). Only Opperd admin can see it."
                />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {textField(
                    "tradeLicenseNumber",
                    "Trade License Number",
                    "Enter trade license number",
                )}
                <DocumentUpload
                    id={`${mode}-tradeLicenseDoc`}
                    label="Trade License Document"
                    file={tradeLicenseFile}
                    onChange={setTradeLicenseFile}
                    existingUrl={profile?.tradeLicenseDocUrl}
                    disabled={busy}
                    hint="Required for Verified Seller. You can create your account with NID now and upload it later from seller settings."
                />
            </div>

            <Button type="submit" disabled={busy} className="h-11 w-full font-semibold sm:w-auto sm:px-8">
                {busy
                    ? "Saving..."
                    : mode === "create"
                      ? "Create Seller Account — Free"
                      : "Save Changes"}
            </Button>
        </form>
    );
}
