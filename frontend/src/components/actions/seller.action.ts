"use server";

import { revalidatePath } from "next/cache";
import { productService } from "@/service/product.service";
import { sellerService, type KycPayload } from "@/service/seller.service";
import type {
    KycStatus,
    PayoutRequestStatus,
    SellerPayload,
    SellerStatus,
} from "@/types/seller.type";

// Client component theke server action diye seller backend call hoy
// (auth cookie httpOnly) — account.action er motoi pattern.
// Backend down thakle clear error ferot jay, fake success na.

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
// Existing media upload (Cloudinary) shudhu image ney — tai NID card /
// trade license document image hishebei upload hoy, PDF na.
const ALLOWED_DOCUMENT_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
];

function revalidateSellerPages() {
    revalidatePath("/dashboard/seller");
    revalidatePath("/sell");
    revalidatePath("/sellers");
}

// NID card / trade license document upload — sell form-er image
// upload pattern-ei (POST /api/v1/media/upload, field "files").
export async function uploadSellerDocumentAction(formData: FormData) {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
        return { success: false as const, error: "Please choose a document image first." };
    }
    if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
        return {
            success: false as const,
            error: "Document must be an image (JPG, PNG, WEBP). Please upload a clear photo or scan.",
        };
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
        return { success: false as const, error: "Document image is larger than 5MB." };
    }

    const uploadData = new FormData();
    uploadData.append("files", file);

    const res = await productService.uploadMedia(uploadData);
    if (res.error || !res.data?.length) {
        return {
            success: false as const,
            error: res.error || "Document upload failed. Please try again.",
            status: res.status,
        };
    }
    return { success: true as const, url: res.data[0] as string };
}

export async function createSellerAction(payload: SellerPayload) {
    const res = await sellerService.create(payload);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidateSellerPages();
    return { success: true as const, data: res.data };
}

export async function updateSellerAction(payload: Partial<SellerPayload>) {
    const res = await sellerService.updateMe(payload);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidateSellerPages();
    return { success: true as const, data: res.data };
}

export async function submitSellerKycAction(payload: KycPayload) {
    const res = await sellerService.submitKyc(payload);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidateSellerPages();
    return { success: true as const, data: res.data };
}

export async function requestSellerPayoutAction(amount: number) {
    if (!Number.isFinite(amount) || amount <= 0) {
        return { success: false as const, error: "Please enter a payout amount greater than 0." };
    }
    const res = await sellerService.requestPayout(amount);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidateSellerPages();
    return { success: true as const, data: res.data };
}

// ---- admin ----

export async function setSellerStatusAction(id: string, status: SellerStatus) {
    const res = await sellerService.adminSetStatus(id, status);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidateSellerPages();
    return { success: true as const };
}

export async function setSellerPayoutStatusAction(id: string, status: PayoutRequestStatus) {
    const res = await sellerService.adminSetPayoutStatus(id, status);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidateSellerPages();
    return { success: true as const };
}

export async function setSellerKycAction(
    id: string,
    status: Extract<KycStatus, "VERIFIED" | "REJECTED">,
    note?: string,
) {
    const res = await sellerService.adminSetKyc(id, status, note);
    if (res.error) {
        return { success: false as const, error: res.error, status: res.status };
    }
    revalidateSellerPages();
    return { success: true as const };
}
