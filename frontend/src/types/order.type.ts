/* eslint-disable @typescript-eslint/no-explicit-any -- backend response shape ekhono final na, normalizer gulo unknown payload parse kore */
// Order / dashboard types + tolerant normalizers.
// Backend response shape ekhono final na, tai field name er common
// variant gulo ekhane handle kora hoy — UI sudhu normalized type dekhe.

import { parseProductImages } from "@/lib/product-images";

export type PaymentMethodChoice = "STRIPE" | "SSLCOMMERZ" | "BKASH" | "NAGAD";

export interface OrderItem {
    id: string;
    productId: string;
    title: string;
    image?: string;
    price: number;
    quantity: number;
}

export interface Order {
    id: string;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    total: number;
    subtotal?: number;
    deliveryCharge?: number;
    createdAt?: string;
    items: OrderItem[];
    shippingName?: string;
    shippingPhone?: string;
    shippingAddress?: string;
    shippingCity?: string;
    customerName?: string;
    customerEmail?: string;
}

export interface MyProduct {
    id: string;
    title: string;
    price: number;
    image?: string;
    status: string;
    createdAt?: string;
    sellerId?: string;
    sellerName?: string;
    sellerEmail?: string;
    description?: string;
    location?: string;
    condition?: string;
    currency?: string;
}

export interface Sale {
    id: string;
    title: string;
    date?: string;
    gross: number;
    commission: number;
    sellerAmount: number;
}

export interface DashboardUser {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    createdAt?: string;
}

export const COMMISSION_RATE = 0.1; // platform commission default 10%

// Backend OrderStatus enum er sathei miliye — onno status PATCH korle
// server validation e reject hobe.
export const ORDER_STATUSES = [
    "PENDING",
    "PAID",
    "SHIPPED",
    "DELIVERED",
    "COMPLETED",
    "CANCELLED",
] as const;

// tracking timeline er step gulo; current step asol status theke ashe
export const TRACKING_STEPS = [
    { key: "PENDING", label: "Order placed" },
    { key: "CONFIRMED", label: "Confirmed" },
    { key: "SHIPPED", label: "Shipped" },
    { key: "DELIVERED", label: "Delivered" },
] as const;

export function trackingStepIndex(status: string): number {
    const s = status.toUpperCase();
    if (s === "DELIVERED" || s === "COMPLETED") return 3;
    if (s === "SHIPPED" || s === "OUT_FOR_DELIVERY") return 2;
    if (s === "CONFIRMED" || s === "PROCESSING" || s === "PAID") return 1;
    return 0; // PENDING ebong onno jekono status
}

export function isOrderCancelled(status: string): boolean {
    const s = status.toUpperCase();
    return s === "CANCELLED" || s === "REFUNDED" || s === "RETURNED";
}

export function formatMoney(amount: number): string {
    const value = Number.isFinite(amount) ? amount : 0;
    return `৳${value.toLocaleString("en-BD", {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;
}

export function formatDate(value?: string): string {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export function prettyStatus(status: string): string {
    return status
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

// ---- tolerant parsing helpers ----

type AnyRecord = Record<string, any>;

function num(...values: any[]): number {
    for (const value of values) {
        const parsed = Number(value);
        if (value !== undefined && value !== null && value !== "" && Number.isFinite(parsed)) {
            return parsed;
        }
    }
    return 0;
}

function str(...values: any[]): string {
    for (const value of values) {
        if (typeof value === "string" && value.trim()) return value;
        if (typeof value === "number") return String(value);
    }
    return "";
}

/** { success, data } wrapper thakle data, na thakle raw payload */
export function unwrap(payload: any): any {
    if (payload && typeof payload === "object" && "data" in payload) {
        return payload.data;
    }
    return payload;
}

/** array ba { items/results/orders/... } type payload theke list ber kore */
export function asList(payload: any, keys: string[] = []): any[] {
    const data = unwrap(payload);
    if (Array.isArray(data)) return data;
    if (data && typeof data === "object") {
        for (const key of [...keys, "items", "results", "data"]) {
            if (Array.isArray(data[key])) return data[key];
        }
    }
    return [];
}

export function normalizeOrder(raw: any): Order {
    const order: AnyRecord = unwrap(raw) ?? {};
    const shipping: AnyRecord = order.shippingInfo ?? order.shipping ?? {};
    const rawItems: any[] = Array.isArray(order.items)
        ? order.items
        : Array.isArray(order.orderItems)
          ? order.orderItems
          : [];

    return {
        id: str(order.id, order.orderId, order._id),
        status: str(order.status, order.orderStatus, "PENDING").toUpperCase(),
        paymentStatus: str(order.paymentStatus, order.payment?.status, "PENDING").toUpperCase(),
        paymentMethod: str(order.paymentMethod, order.payment?.method).toUpperCase(),
        total: num(order.totalAmount, order.total, order.grandTotal, order.amount),
        subtotal: num(order.subtotal, order.subTotal) || undefined,
        deliveryCharge: num(order.deliveryCharge, order.shippingCharge, order.shippingCost) || undefined,
        createdAt: str(order.createdAt, order.placedAt, order.date) || undefined,
        items: rawItems.map((item: AnyRecord, index: number) => {
            const product: AnyRecord = item.product ?? {};
            return {
                id: str(item.id, item._id, `${index}`),
                productId: str(item.productId, product.id),
                title: str(item.title, item.name, item.productTitle, product.productTitle, product.title, product.name, "Product"),
                image:
                    parseProductImages(item.images ?? product.images, item.thumbnail ?? product.thumbnail)[0] ||
                    str(item.image) ||
                    undefined,
                price: num(item.price, item.unitPrice, product.price),
                quantity: num(item.quantity, item.qty, 1) || 1,
            };
        }),
        shippingName: str(order.shippingName, shipping.name, shipping.fullName) || undefined,
        shippingPhone: str(order.shippingPhone, shipping.phone) || undefined,
        shippingAddress: str(order.shippingAddress, shipping.address) || undefined,
        shippingCity: str(order.shippingCity, shipping.city) || undefined,
        customerName: str(order.customer?.name, order.user?.name, order.buyer?.name) || undefined,
        customerEmail: str(order.customer?.email, order.user?.email, order.buyer?.email) || undefined,
    };
}

export function normalizeProduct(raw: any): MyProduct {
    const product: AnyRecord = raw ?? {};
    return {
        id: str(product.id, product._id),
        title: str(product.productTitle, product.title, product.name, "Untitled product"),
        price: num(product.price),
        image: parseProductImages(product.images, product.thumbnail)[0] || str(product.image) || undefined,
        status: str(
            product.status,
            product.isApproved === false ? "PENDING" : "",
            product.isApproved === true ? "ACTIVE" : "",
            "ACTIVE",
        ).toUpperCase(),
        createdAt: str(product.createdAt) || undefined,
        sellerId: str(product.sellerId, product.seller?.id, product.user?.id) || undefined,
        sellerName: str(product.seller?.name, product.user?.name) || undefined,
        sellerEmail: str(product.seller?.email, product.user?.email) || undefined,
        description: str(product.description) || undefined,
        location: str(product.location) || undefined,
        condition: str(product.productCondition, product.condition) || undefined,
        currency: str(product.currency) || undefined,
    };
}

export function normalizeSale(raw: any): Sale {
    const sale: AnyRecord = raw ?? {};
    const gross = num(sale.grossAmount, sale.gross, sale.totalAmount, sale.amount, sale.price, sale.product?.price);
    const commission = num(sale.commissionAmount, sale.commission) || gross * COMMISSION_RATE;
    const sellerAmount =
        num(sale.sellerAmount, sale.netAmount, sale.payoutAmount, sale.earning) || gross - commission;
    return {
        id: str(sale.id, sale._id, sale.orderId),
        title: str(sale.title, sale.productTitle, sale.product?.productTitle, sale.product?.title, "Sold product"),
        date: str(sale.soldAt, sale.createdAt, sale.date) || undefined,
        gross,
        commission,
        sellerAmount,
    };
}

export function normalizeUser(raw: any): DashboardUser {
    const user: AnyRecord = raw ?? {};
    return {
        id: str(user.id, user._id),
        name: str(user.name, "—"),
        email: str(user.email, "—"),
        role: str(user.role, "CUSTOMER").toUpperCase(),
        status: str(user.status, user.isBlocked ? "BLOCKED" : "", "ACTIVE").toUpperCase(),
        createdAt: str(user.createdAt) || undefined,
    };
}

export { num as pickNumber, str as pickString };
