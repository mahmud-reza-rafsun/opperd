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
    createStripeCheckout: (orderId: string) =>
        apiFetch("/payments/stripe/checkout", { method: "POST", body: { orderId } }),

    // SSLCommerz gateway -> { gatewayUrl }; method dile gateway page e
    // shudhu bKash ba Nagad dekhabe, na dile sob method (card shoho).
    initSslCommerz: (orderId: string, method?: "BKASH" | "NAGAD") =>
        apiFetch("/payments/sslcommerz/init", {
            method: "POST",
            body: { orderId, ...(method ? { method } : {}) },
        }),
};
