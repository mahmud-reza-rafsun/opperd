"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import DocumentUpload from "@/components/seller/DocumentUpload";
import {
    submitSellerKycAction,
    updateSellerAction,
    uploadSellerDocumentAction,
} from "@/components/actions/seller.action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    isValidNidNumber,
    KYC_LABELS,
    type KycStatus,
    type SellerProfile,
} from "@/types/seller.type";

const KYC_STYLES: Record<KycStatus, string> = {
    NOT_SUBMITTED: "bg-slate-200 text-slate-700 dark:bg-neutral-800 dark:text-neutral-300",
    PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    VERIFIED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    REJECTED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
};

export function KycBadge({ status }: { status: KycStatus }) {
    return (
        <Badge variant="secondary" className={`whitespace-nowrap border-transparent ${KYC_STYLES[status]}`}>
            KYC: {KYC_LABELS[status]}
        </Badge>
    );
}

// KYC status card: NID diye verification pending/verified bojha jay.
// Complete na hole ekhan thekei pore submit kora jay —
// NID must, trade license optional.
export default function KycCard({ profile }: { profile: SellerProfile }) {
    const router = useRouter();
    const nidComplete = Boolean(profile.nidNumber && profile.nidCardUrl);
    const [nidNumber, setNidNumber] = useState(profile.nidNumber ?? "");
    const [nidCardFile, setNidCardFile] = useState<File | null>(null);
    const [tradeLicenseNumber, setTradeLicenseNumber] = useState(profile.tradeLicenseNumber ?? "");
    const [tradeLicenseFile, setTradeLicenseFile] = useState<File | null>(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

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
        if (!nidNumber.trim()) {
            setError("NID number is required for KYC verification.");
            return;
        }
        if (!isValidNidNumber(nidNumber)) {
            setError("Please enter a valid NID number (10, 13 or 17 digits).");
            return;
        }
        if (!profile.nidCardUrl && !nidCardFile) {
            setError("NID card image is required for KYC verification. Please upload a photo of your NID card.");
            return;
        }
        // Backend /seller/kyc trade license number + document dutai chay.
        // Trade license optional — na dile NID diyei KYC pending thakbe,
        // kintu ekta dile dutai dite hobe.
        const tradeLicenseProvided = Boolean(tradeLicenseNumber.trim() || tradeLicenseFile);
        if (
            tradeLicenseProvided &&
            (!tradeLicenseNumber.trim() || (!tradeLicenseFile && !profile.tradeLicenseDocUrl))
        ) {
            setError(
                "To submit a trade license, both the trade license number and document image are required. Trade license is optional — you can leave both empty.",
            );
            return;
        }
        const nidChanged =
            Boolean(nidCardFile) ||
            nidNumber.replace(/[\s-]/g, "") !== (profile.nidNumber ?? "");
        if (!nidChanged && !tradeLicenseProvided) {
            setError(
                profile.kycStatus === "PENDING"
                    ? "Your NID is already submitted and verification is pending. You can add a trade license (optional) or update your NID document."
                    : "Please update your NID document or add a trade license (number + document) to submit KYC again.",
            );
            return;
        }
        setError("");
        setBusy(true);
        try {
            const nidCardUrl = nidCardFile ? await uploadDocument(nidCardFile) : profile.nidCardUrl;
            const tradeLicenseDocUrl = tradeLicenseFile
                ? await uploadDocument(tradeLicenseFile)
                : profile.tradeLicenseDocUrl;

            // NID notun/bodlano hole profile update — backend tokhon
            // KYC abar PENDING kore admin review-e pathay.
            if (nidChanged || !nidComplete) {
                const patch = await updateSellerAction({
                    nidNumber: nidNumber.replace(/[\s-]/g, ""),
                    ...(nidCardUrl ? { nidCardUrl } : {}),
                });
                if (!patch.success) throw new Error(patch.error);
            }

            if (tradeLicenseProvided && tradeLicenseDocUrl) {
                const result = await submitSellerKycAction({
                    tradeLicenseNumber: tradeLicenseNumber.trim(),
                    tradeLicenseDocUrl,
                });
                if (!result.success) throw new Error(result.error);
            }

            toast.success("KYC submitted. Verification is now pending.");
            setNidCardFile(null);
            setTradeLicenseFile(null);
            router.refresh();
        } catch (err) {
            const message = err instanceof Error ? err.message : "KYC could not be submitted. Please try again.";
            setError(message);
            toast.error(message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex flex-wrap items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    Seller Verification (KYC)
                    <KycBadge status={profile.kycStatus} />
                    {profile.kycStatus === "VERIFIED" && (
                        <Badge variant="secondary" className="border-transparent bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                            <BadgeCheck className="h-3.5 w-3.5" /> Verified Seller
                        </Badge>
                    )}
                </CardTitle>
                <CardDescription>
                    {profile.kycStatus === "VERIFIED"
                        ? "Your NID is verified. Buyers can see the Verified Seller badge on your shop."
                        : profile.kycStatus === "PENDING"
                          ? "Your NID documents are with Opperd admin for verification. You can still sell while it is pending."
                          : profile.kycStatus === "REJECTED"
                            ? "Your KYC was rejected. Please check your documents and submit again."
                            : "Submit your NID to verify your seller account. Trade license is optional."}
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                {profile.kycStatus === "REJECTED" && profile.kycNote && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm break-words text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                        Admin note: {profile.kycNote}
                    </p>
                )}

                <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    <div>
                        <dt className="text-muted-foreground">NID number</dt>
                        <dd className="font-medium break-all">{profile.nidNumber || "Not submitted"}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">NID card</dt>
                        <dd className="font-medium">{profile.nidCardUrl ? "Uploaded" : "Not submitted"}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">Trade license number</dt>
                        <dd className="font-medium break-all">{profile.tradeLicenseNumber || "— (optional)"}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground">Trade license document</dt>
                        <dd className="font-medium">{profile.tradeLicenseDocUrl ? "Uploaded" : "— (optional)"}</dd>
                    </div>
                </dl>

                {profile.kycStatus !== "VERIFIED" && (
                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 border-t border-border/60 pt-4">
                        {error && (
                            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm break-words text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                                {error}
                            </p>
                        )}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="grid min-w-0 gap-2">
                                <Label htmlFor="kyc-nidNumber">NID Number *</Label>
                                <Input
                                    id="kyc-nidNumber"
                                    value={nidNumber}
                                    onChange={(e) => setNidNumber(e.target.value)}
                                    placeholder="Enter your NID number"
                                    className="h-11 px-4"
                                    disabled={busy}
                                />
                            </div>
                            <DocumentUpload
                                id="kyc-nidCard"
                                label="NID Card Image"
                                required={!profile.nidCardUrl}
                                file={nidCardFile}
                                onChange={setNidCardFile}
                                existingUrl={profile.nidCardUrl}
                                disabled={busy}
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="grid min-w-0 gap-2">
                                <Label htmlFor="kyc-tradeLicenseNumber">Trade License Number (optional)</Label>
                                <Input
                                    id="kyc-tradeLicenseNumber"
                                    value={tradeLicenseNumber}
                                    onChange={(e) => setTradeLicenseNumber(e.target.value)}
                                    placeholder="Enter trade license number (optional)"
                                    className="h-11 px-4"
                                    disabled={busy}
                                />
                            </div>
                            <DocumentUpload
                                id="kyc-tradeLicenseDoc"
                                label="Trade License Document"
                                file={tradeLicenseFile}
                                onChange={setTradeLicenseFile}
                                existingUrl={profile.tradeLicenseDocUrl}
                                disabled={busy}
                                hint="Optional — KYC can be verified with NID only."
                            />
                        </div>
                        <Button type="submit" disabled={busy} className="h-11 w-full font-semibold sm:w-auto sm:px-8">
                            {busy ? "Submitting..." : "Submit KYC"}
                        </Button>
                    </form>
                )}
            </CardContent>
        </Card>
    );
}
