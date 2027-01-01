import { apiFetch } from "@/service/api-client";
import type { PaymentMethodChoice } from "@/types/order.type";

export interface CreateOrderPayload {
    items: { productId: string; quantity: number }[];
    shippingName: string;
    shippingPhone: string;
    shippingAddress: string;
    shippingCity: string;
    shippingPostalCode?: string;
    paymentMethod: PaymentMethodChoice;
    couponCode?: string;
    buyerCountryCode?: string;
}

export const orderService = {
    createOrder: (payload: CreateOrderPayload) =>
        apiFetch("/orders", { method: "POST", body: payload }),

    getMyOrders: () => apiFetch("/orders/my"),

    // Admin: sob order (GET /orders, admin role lage)
    getAllOrders: () => apiFetch("/orders?limit=100"),

    getOrderById: (id: string) => apiFetch(`/orders/${encodeURIComponent(id)}`),

    updateOrderStatus: (id: string, status: string) =>
        apiFetch(`/orders/${encodeURIComponent(id)}/status`, {
            method: "PATCH",
            body: { status },
        }),

    // Stripe hosted checkout session -> { url }
    createStripeCheckout: (orderId: string, buyerCountryCode?: string) =>
        apiFetch("/payments/stripe/checkout", {
            method: "POST",
            body: { orderId, buyerCountryCode },
        }),

    // bKash direct merchant (tokenized checkout) -> { gatewayUrl }
    initBkash: (orderId: string, buyerCountryCode?: string) =>
        apiFetch("/payments/bkash/create", {
            method: "POST",
            body: { orderId, buyerCountryCode },
        }),

    // Admin refund: order er completed payment gateway diye ferot
    blockPhone: (phone: string, reason?: string) =>
        apiFetch("/orders/blocked-phones", { method: "POST", body: { phone, reason } }),

    refundOrder: (orderId: string, reason?: string) =>
        apiFetch("/payments/refund", {
            method: "POST",
            body: { orderId, ...(reason ? { reason } : {}) },
        }),
};
