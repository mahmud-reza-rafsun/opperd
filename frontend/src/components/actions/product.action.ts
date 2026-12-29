"use server";

import { productService } from "@/service/product.service";
import { revalidatePath } from "next/cache";

const CONDITIONS = ["NEW", "LIKE_NEW", "GOOD", "FAIR", "FOR_PARTS"];
const CURRENCIES = ["BDT", "USD", "GBP", "EUR", "AED", "SAR"];
const MAX_IMAGES = 6;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// Sell flow step 1: local preview theke file gula backend media upload
// API-te (Cloudinary) pathai, URL list ferot pai.
export async function uploadProductImages(formData: FormData) {
    try {
        const files = formData
            .getAll("files")
            .filter((entry): entry is File => entry instanceof File && entry.size > 0);

        if (files.length === 0) {
            return { success: false, error: "Please add at least one product image." };
        }
        if (files.length > MAX_IMAGES) {
            return { success: false, error: `You can upload up to ${MAX_IMAGES} images.` };
        }
        for (const file of files) {
            if (!file.type.startsWith("image/")) {
                return { success: false, error: `"${file.name}" is not an image file.` };
            }
            if (file.size > MAX_IMAGE_BYTES) {
                return { success: false, error: `"${file.name}" is larger than 5MB.` };
            }
        }

        const uploadData = new FormData();
        files.forEach((file) => uploadData.append("files", file));

        const res = await productService.uploadMedia(uploadData);
        if (res.error || !res.data) {
            return {
                success: false,
                error: res.error || "Image upload failed. Please try again.",
                status: res.status,
            };
        }
        return { success: true, urls: res.data };
    } catch (error: any) {
        return {
            success: false,
            error: error?.message || "Image upload failed. Please try again.",
        };
    }
}

// Sell flow step 2: upload theke pawa URL diye product create.
export async function sellProducts(payloadData: any) {
    try {
        const payload = {
            productTitle: String(payloadData?.productTitle ?? "").trim(),
            description: String(payloadData?.description ?? "").trim(),
            categoryId: String(payloadData?.categoryId ?? ""),
            price: Number(payloadData?.price),
            currency: CURRENCIES.includes(payloadData?.currency)
                ? payloadData.currency
                : "EUR",
            productCondition: CONDITIONS.includes(payloadData?.productCondition)
                ? payloadData.productCondition
                : "GOOD",
            listingType: "SELL",
            location: String(payloadData?.location ?? "").trim(),
            deliveryDays: Number(payloadData?.deliveryDays),
            quantity: Number(payloadData?.quantity ?? 1),
            tags: Array.isArray(payloadData?.tags) ? payloadData.tags : [],
            images: String(payloadData?.images ?? ""),
            ...(payloadData?.thumbnail
                ? { thumbnail: String(payloadData.thumbnail) }
                : {}),
        };

        if (payload.productTitle.length < 3) {
            return { success: false, error: "Title must be at least 3 characters." };
        }
        if (payload.description.length < 10) {
            return { success: false, error: "Description must be at least 10 characters." };
        }
        if (!payload.categoryId) {
            return { success: false, error: "Please select a category." };
        }
        if (!Number.isFinite(payload.price) || payload.price <= 0) {
            return { success: false, error: "Price must be greater than 0." };
        }
        if (!payload.location) {
            return { success: false, error: "Please enter your location." };
        }
        if (!Number.isInteger(payload.deliveryDays) || payload.deliveryDays <= 0) {
            return { success: false, error: "Delivery days must be a positive number." };
        }
        if (!Number.isInteger(payload.quantity) || payload.quantity < 0) {
            return { success: false, error: "Quantity must be 0 or more." };
        }
        if (!payload.images) {
            return { success: false, error: "Please add at least one product image." };
        }

        const res = await productService.sellsProducts(payload);

        if (!res.error) {
            revalidatePath("/");
            revalidatePath("/products");
            return { success: true, data: res.data };
        }

        return { success: false, error: res.error };
    } catch (error: any) {
        return { success: false, error: error?.message || "An error occurred" };
    }
}

// Product list pagination: API page/limit diye page ana hoy. Backend jodi
// ekhono page/limit support na kore (error dey), tokhon params chara ene
// client slice kore dei — list kokhonoi vange na.
export async function getProductsPage(params: {
    page: number;
    limit: number;
    categoryId?: string;
    searchTerm?: string;
    location?: string;
}) {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(48, Math.max(1, params.limit || 12));
    try {
        const res = await productService.getAllProducts({
            page,
            limit,
            categoryId: params.categoryId,
            searchTerm: params.searchTerm,
            location: params.location,
        });

        if (!res.error && res.data) {
            return { success: true, ...normalizeProductPage(res.data, page, limit) };
        }

        // fallback: page/limit chara
        const fallback = await productService.getAllProducts({
            categoryId: params.categoryId,
            searchTerm: params.searchTerm,
            location: params.location,
        });
        if (fallback.error || !fallback.data) {
            return {
                success: false,
                error: fallback.error || res.error || "Failed to load products.",
                items: [],
                page,
                totalPages: page,
                hasMore: false,
            };
        }
        const all = extractItems(fallback.data);
        const start = (page - 1) * limit;
        return {
            success: true,
            items: all.slice(start, start + limit),
            page,
            totalPages: Math.max(1, Math.ceil(all.length / limit)),
            hasMore: start + limit < all.length,
        };
    } catch (error: any) {
        return {
            success: false,
            error: error?.message || "Failed to load products.",
            items: [],
            page,
            totalPages: page,
            hasMore: false,
        };
    }
}

function extractItems(payload: any): any[] {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.data?.data)) return payload.data.data;
    if (Array.isArray(payload?.items)) return payload.items;
    return [];
}

function normalizeProductPage(payload: any, page: number, limit: number) {
    const items = extractItems(payload);
    const meta = payload?.meta ?? payload?.pagination ?? payload?.data?.meta ?? {};
    const total = Number(meta.total ?? meta.totalItems ?? payload?.total);
    const totalPages = Number(
        meta.totalPages ?? (Number.isFinite(total) ? Math.ceil(total / limit) : NaN),
    );
    const hasMore =
        typeof meta.hasMore === "boolean"
            ? meta.hasMore
            : Number.isFinite(totalPages)
              ? page < totalPages
              : items.length === limit;
    return {
        items,
        page: Number(meta.page ?? page) || page,
        totalPages: Number.isFinite(totalPages) ? totalPages : hasMore ? page + 1 : page,
        hasMore,
    };
}
