"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/service/api-client";

// Admin product manage: existing backend API-i use kori —
// PATCH /products/:id (edit) ar DELETE /products/:id (delete).
// Backend nijei check kore: nijer product othoba admin holei hobe.

export interface ProductEditInput {
    productTitle: string;
    price: number;
    location?: string;
    description?: string;
    productCondition?: string;
}

const CONDITIONS = ["NEW", "LIKE_NEW", "GOOD", "FAIR", "FOR_PARTS"];

function revalidateProductPages() {
    revalidatePath("/manage-products");
    revalidatePath("/dashboard");
    revalidatePath("/products");
    revalidatePath("/");
}

export async function updateProductAction(id: string, input: ProductEditInput) {
    if (!id) return { success: false, error: "Product not found." };

    const productTitle = input.productTitle?.trim() || "";
    if (productTitle.length < 3) {
        return { success: false, error: "Title must be at least 3 characters." };
    }
    if (!Number.isFinite(input.price) || input.price <= 0) {
        return { success: false, error: "Price must be greater than 0." };
    }
    const description = input.description?.trim() || "";
    if (description && description.length < 10) {
        return { success: false, error: "Description must be at least 10 characters." };
    }

    const body: Record<string, unknown> = {
        productTitle,
        price: input.price,
    };
    if (input.location?.trim()) body.location = input.location.trim();
    if (description) body.description = description;
    if (input.productCondition && CONDITIONS.includes(input.productCondition)) {
        body.productCondition = input.productCondition;
    }

    const res = await apiFetch(`/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body,
    });
    if (res.error) return { success: false, error: res.error };

    revalidateProductPages();
    return { success: true, error: null };
}

export async function deleteProductAction(id: string) {
    if (!id) return { success: false, error: "Product not found." };

    const res = await apiFetch(`/products/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
    if (res.error) return { success: false, error: res.error };

    revalidateProductPages();
    return { success: true, error: null };
}
