"use server";

import { revalidatePath } from "next/cache";
import { orderService, type CreateOrderPayload } from "@/service/order.service";
import { dashboardService } from "@/service/dashboard.service";
import { pickString, unwrap, type PaymentMethodChoice } from "@/types/order.type";

export interface PlaceOrderResult {
    success: boolean;
    orderId?: string;
    redirectUrl?: string;
    error?: string;
}

async function startPayment(
    orderId: string,
    paymentMethod: PaymentMethodChoice,
    buyerCountryCode?: string,
): Promise<{ redirectUrl?: string; error?: string }> {
    const res =
        paymentMethod === "STRIPE"
            ? await orderService.createStripeCheckout(orderId, buyerCountryCode)
            : await orderService.initBkash(orderId, buyerCountryCode);

    if (res.error || !res.data) {
        const gateway = paymentMethod === "STRIPE" ? "Stripe" : "bKash";
        const raw = res.error || "";
        // Env/config na thakle backend raw 500 dey — user-ke clear kore boli
        // payment ekhono configure hoy nai, fake success na.
        const looksUnconfigured =
            res.status === 0 ||
            res.status >= 500 ||
            /env|config|secret|api.?key|not configured|missing/i.test(raw);
        return {
            // Raw backend error-e env variable-er naam thakte pare — user-ke na.
            error: looksUnconfigured
                ? `${gateway} payment could not be started — the payment gateway may not be configured yet. No payment was taken. Please try again later or contact support.`
                : raw || "Could not start the payment. Please try again.",
        };
    }

    const data = unwrap(res.data);
    const redirectUrl = pickString(data?.url, data?.gatewayUrl, data?.redirectUrl, data?.paymentUrl);
    if (!redirectUrl) {
        return { error: "Payment gateway did not return a payment link. Please try again from your order page." };
    }
    return { redirectUrl };
}

/**
 * Order create kore payment gateway te redirect korar URL dey.
 * Order create hoye payment init fail hole orderId shoho error ashe,
 * jate user order page theke abar payment try korte pare — fake success na.
 */
export async function placeOrder(payload: CreateOrderPayload): Promise<PlaceOrderResult> {
    if (!payload.items?.length) {
        return { success: false, error: "Your cart is empty." };
    }
    if (!["STRIPE", "BKASH"].includes(payload.paymentMethod)) {
        return { success: false, error: "Please choose a payment method." };
    }
    // Demo/show product DB-te nai — backend-e pathiye bhul error na diye
    // ekhanei clear message, fake success kokhonoi na.
    if (payload.items.some((item) => item.productId.startsWith("demo-"))) {
        return {
            success: false,
            error: "This cart contains demo/show products, which cannot be ordered yet. Please remove the demo items from your cart to place a real order.",
        };
    }

    const orderRes = await orderService.createOrder(payload);
    if (orderRes.error || !orderRes.data) {
        const raw = orderRes.error || "";
        return {
            success: false,
            error:
                orderRes.status === 0 || orderRes.status >= 500
                    ? "Order could not be placed — the server may not be configured yet. No payment was taken. Please try again later."
                    : raw || "Could not place the order. Please try again.",
        };
    }

    const order = unwrap(orderRes.data);
    const orderId = pickString(order?.id, order?.orderId, order?._id);
    if (!orderId) {
        return { success: false, error: "Order was created but no order ID was returned. Please check My Orders." };
    }

    revalidatePath("/orders");
    revalidatePath("/dashboard");

    const payment = await startPayment(orderId, payload.paymentMethod, payload.buyerCountryCode);
    if (payment.error || !payment.redirectUrl) {
        return {
            success: false,
            orderId,
            error: `Your order was placed, but payment could not be started: ${payment.error}`,
        };
    }

    return { success: true, orderId, redirectUrl: payment.redirectUrl };
}

/** Unpaid order er jonno abar payment start kora (order tracking page theke) */
export async function retryPayment(
    orderId: string,
    paymentMethod: PaymentMethodChoice,
    buyerCountryCode?: string,
): Promise<PlaceOrderResult> {
    if (!orderId) return { success: false, error: "Order ID is missing." };
    const payment = await startPayment(orderId, paymentMethod, buyerCountryCode);
    if (payment.error || !payment.redirectUrl) {
        return { success: false, orderId, error: payment.error };
    }
    return { success: true, orderId, redirectUrl: payment.redirectUrl };
}

export async function approveProduct(productId: string) {
    const res = await dashboardService.approveProduct(productId);
    if (res.error) return { success: false, error: res.error };
    revalidatePath("/manage-products");
    revalidatePath("/dashboard");
    return { success: true };
}

export async function updateOrderStatus(orderId: string, status: string) {
    const res = await orderService.updateOrderStatus(orderId, status);
    if (res.error) return { success: false, error: res.error };
    revalidatePath("/manage-orders");
    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);
    return { success: true };
}

/** Admin refund — gateway diye original method e taka ferot */
export async function refundOrder(orderId: string) {
    const res = await orderService.refundOrder(orderId);
    if (res.error) return { success: false, error: res.error };
    revalidatePath("/manage-orders");
    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);
    return { success: true };
}

/** Admin/CX: fake number blacklist — ei number diye ar order hobe na */
export async function blockPhoneAction(phone: string) {
    const res = await orderService.blockPhone(phone, "Blocked from admin orders");
    if (res.error) return { success: false, error: res.error };
    revalidatePath("/manage-orders");
    return { success: true };
}
