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
): Promise<{ redirectUrl?: string; error?: string }> {
    const res =
        paymentMethod === "STRIPE"
            ? await orderService.createStripeCheckout(orderId)
            : await orderService.initSslCommerz(orderId);

    if (res.error || !res.data) {
        return { error: res.error || "Could not start the payment. Please try again." };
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
    if (payload.paymentMethod !== "STRIPE" && payload.paymentMethod !== "SSLCOMMERZ") {
        return { success: false, error: "Please choose a payment method." };
    }

    const orderRes = await orderService.createOrder(payload);
    if (orderRes.error || !orderRes.data) {
        return { success: false, error: orderRes.error || "Could not place the order. Please try again." };
    }

    const order = unwrap(orderRes.data);
    const orderId = pickString(order?.id, order?.orderId, order?._id);
    if (!orderId) {
        return { success: false, error: "Order was created but no order ID was returned. Please check My Orders." };
    }

    revalidatePath("/orders");
    revalidatePath("/dashboard");

    const payment = await startPayment(orderId, payload.paymentMethod);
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
): Promise<PlaceOrderResult> {
    if (!orderId) return { success: false, error: "Order ID is missing." };
    const payment = await startPayment(orderId, paymentMethod);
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
