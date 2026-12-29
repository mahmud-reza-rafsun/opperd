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
    quantity?: number;
    status?: string;
}

export type ProductAvailability = "ACTIVE" | "UNAVAILABLE" | "OUT_OF_STOCK";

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
    if (input.quantity !== undefined) body.quantity = input.quantity;
    if (
        input.status &&
        ["ACTIVE", "UNAVAILABLE", "OUT_OF_STOCK", "BANNED"].includes(input.status)
    ) {
        body.status = input.status;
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

// Admin/CX stock control: available / not available / stock out + quantity.
// Backend-i final status thik kore (quantity 0 = stock out).
export async function updateProductStockAction(
    id: string,
    status: ProductAvailability,
    quantity: number,
) {
    if (!id) return { success: false, error: "Product not found." };
    if (!["ACTIVE", "UNAVAILABLE", "OUT_OF_STOCK"].includes(status)) {
        return { success: false, error: "Invalid availability." };
    }
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 100000) {
        return { success: false, error: "Quantity must be 0 or more." };
    }
    const res = await apiFetch(`/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { status, quantity },
    });
    if (res.error) return { success: false, error: res.error };
    revalidateProductPages();
    return { success: true, error: null };
}
