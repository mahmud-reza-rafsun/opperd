/* eslint-disable @typescript-eslint/no-explicit-any -- backend seller response shape tolerant parse kori */
// Seller account types + normalizer.
// Backend contract: profile, dashboard, admin list — shape ektu
// edik-odik holeo UI jeno na bhange, tai ekhane normalize kori.

export type PayoutMethod = "BKASH" | "BANK";
export type SellerStatus = "ACTIVE" | "SUSPENDED";
export type KycStatus =
    | "NOT_SUBMITTED"
    | "NID_SUBMITTED"
    | "PENDING"
    | "VERIFIED"
    | "REJECTED";
export type PayoutRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "PAID";

export interface SellerProfile {
    id: string;
    shopName: string;
    phone: string;
    payoutMethod: PayoutMethod;
    bkashNumber?: string;
    bankName?: string;
    bankAccountName?: string;
    bankAccountNumber?: string;
    address?: string;
    city?: string;
    country?: string;
    status: SellerStatus;
    // KYC — NID diye account, Verified Seller hote trade license-o must.
    // NID number/card shudhu nijer dashboard + admin page-e dekha jay,
    // public kothao na.
    nidNumber?: string;
    nidCardUrl?: string;
    tradeLicenseNumber?: string;
    tradeLicenseDocUrl?: string;
    kycStatus: KycStatus;
    kycNote?: string;
    createdAt?: string;
}

// Signup / setup / edit form theke backend-e jawa payload.
export interface SellerPayload {
    shopName: string;
    phone: string;
    payoutMethod: PayoutMethod;
    bkashNumber?: string;
    bankName?: string;
    bankAccountName?: string;
    bankAccountNumber?: string;
    address: string;
    city: string;
    country?: string;
    nidNumber: string;
    nidCardUrl?: string;
    tradeLicenseNumber?: string;
    tradeLicenseDocUrl?: string;
}

export interface SellerStats {
    totalProducts: number;
    activeProducts: number;
    soldCount: number;
    totalEarning: number;
    pendingEarning: number;
    availableEarning: number;
    availableBalance: number;
}

export interface SellerProduct {
    id: string;
    title: string;
    price: number;
    image?: string;
    status: string;
    createdAt?: string;
}

export interface SellerSoldOrder {
    // id = order id (track page-er link), orderItem id na
    id: string;
    title: string;
    status: string;
    paymentStatus: string;
    total: number;
    createdAt?: string;
    updatedAt?: string;
    paidAt?: string;
    refundedAt?: string;
    statusHistory: { status: string; createdAt?: string }[];
    buyerName?: string;
}

export interface SellerEarning {
    id: string;
    title: string;
    amount: number;
    status: string;
    createdAt?: string;
}

export interface PayoutRequest {
    id: string;
    amount: number;
    status: PayoutRequestStatus | string;
    method?: string;
    createdAt?: string;
    // Admin list-e payout request seller shoho ashte pare.
    sellerId?: string;
    shopName?: string;
}

export interface SellerDashboardData {
    profile: SellerProfile | null;
    stats: SellerStats;
    products: SellerProduct[];
    soldOrders: SellerSoldOrder[];
    earnings: SellerEarning[];
    payoutRequests: PayoutRequest[];
}

export interface AdminSeller extends SellerProfile {
    ownerName: string;
    ownerEmail: string;
    ownerImage?: string;
    productCount: number;
    totalEarning: number;
    pendingPayouts: number;
    payoutRequests: PayoutRequest[];
}

// ---- tolerant parsing helpers (order.type er motoi) ----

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

function list(...values: any[]): any[] {
    for (const value of values) {
        if (Array.isArray(value)) return value;
    }
    return [];
}

function kycStatus(value: any): KycStatus {
    const key = str(value).toUpperCase();
    if (
        key === "NID_SUBMITTED" ||
        key === "PENDING" ||
        key === "VERIFIED" ||
        key === "REJECTED"
    )
        return key;
    return "NOT_SUBMITTED";
}

/** Trade license number + document dutai submit kora ache kina. */
export function hasTradeLicense(profile: SellerProfile): boolean {
    return Boolean(profile.tradeLicenseNumber && profile.tradeLicenseDocUrl);
}

/** Verified Seller shudhu NID + trade license verify holei. */
export function isVerifiedSeller(profile: SellerProfile): boolean {
    return (
        profile.kycStatus === "VERIFIED" &&
        Boolean(profile.nidNumber && profile.nidCardUrl) &&
        hasTradeLicense(profile)
    );
}

/** { profile } wrapper ba direct profile — profile na thakle null. */
export function normalizeSellerProfile(raw: any): SellerProfile | null {
    const profile: AnyRecord | null =
        raw && typeof raw === "object"
            ? "profile" in raw
                ? raw.profile
                : raw
            : null;
    if (!profile || typeof profile !== "object" || !str(profile.id, profile.shopName)) {
        return null;
    }
    return {
        id: str(profile.id, profile._id),
        shopName: str(profile.shopName, profile.name, "My Shop"),
        phone: str(profile.phone),
        payoutMethod: str(profile.payoutMethod).toUpperCase() === "BANK" ? "BANK" : "BKASH",
        bkashNumber: str(profile.bkashNumber) || undefined,
        bankName: str(profile.bankName) || undefined,
        bankAccountName: str(profile.bankAccountName) || undefined,
        bankAccountNumber: str(profile.bankAccountNumber) || undefined,
        address: str(profile.address) || undefined,
        city: str(profile.city) || undefined,
        country: str(profile.country) || undefined,
        status: str(profile.status).toUpperCase() === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
        nidNumber: str(profile.nidNumber) || undefined,
        nidCardUrl: str(profile.nidCardUrl) || undefined,
        tradeLicenseNumber: str(profile.tradeLicenseNumber) || undefined,
        tradeLicenseDocUrl: str(profile.tradeLicenseDocUrl) || undefined,
        kycStatus: kycStatus(profile.kycStatus),
        kycNote: str(profile.kycNote) || undefined,
        createdAt: str(profile.createdAt) || undefined,
    };
}

export function normalizePayoutRequest(raw: any, seller?: { id?: string; shopName?: string }): PayoutRequest {
    const item: AnyRecord = raw ?? {};
    return {
        id: str(item.id, item._id),
        amount: num(item.amount),
        status: str(item.status, "PENDING").toUpperCase(),
        method: str(item.method, item.payoutMethod) || undefined,
        createdAt: str(item.createdAt, item.requestedAt) || undefined,
        sellerId: str(item.sellerId, item.seller?.id, seller?.id) || undefined,
        shopName: str(item.shopName, item.seller?.shopName, seller?.shopName) || undefined,
    };
}

export function normalizeSellerDashboard(raw: any): SellerDashboardData {
    const data: AnyRecord = raw && typeof raw === "object" ? raw : {};
    const stats: AnyRecord = data.stats ?? {};
    const products = list(data.products).map((item: AnyRecord) => ({
        id: str(item.id, item._id),
        title: str(item.productTitle, item.title, item.name, "Untitled product"),
        price: num(item.price),
        image:
            str(item.thumbnail, item.image) ||
            (Array.isArray(item.images) ? str(item.images[0]) : "") ||
            undefined,
        status: str(item.status, "ACTIVE").toUpperCase(),
        createdAt: str(item.createdAt) || undefined,
    }));
    return {
        profile: normalizeSellerProfile(data.profile ?? data),
        stats: {
            totalProducts: num(stats.totalProducts, products.length),
            activeProducts: num(
                stats.activeProducts,
                products.filter((p) => p.status === "ACTIVE").length,
            ),
            soldCount: num(stats.soldCount, stats.totalSold),
            totalEarning: num(stats.totalEarning, stats.totalEarnings),
            pendingEarning: num(stats.pendingEarning),
            availableEarning: num(stats.availableEarning),
            availableBalance: num(stats.availableBalance, stats.availableEarning),
        },
        products,
        soldOrders: list(data.soldOrders, data.orders).map((item: AnyRecord) => ({
            id: str(item.orderId, item.order?.id, item.id, item._id),
            title: str(
                item.title,
                item.productTitle,
                item.product?.productTitle,
                item.product?.title,
                item.items?.[0]?.title,
                item.items?.[0]?.product?.productTitle,
                "Sold product",
            ),
            status: str(item.order?.status, item.status, item.orderStatus, "PENDING").toUpperCase(),
            paymentStatus: (Array.isArray(item.order?.payments) ? item.order.payments : []).some(
                (payment: AnyRecord) => payment?.status === "REFUNDED",
            )
                ? "REFUNDED"
                : str(item.paymentStatus, item.order?.paymentStatus, "PENDING").toUpperCase(),
            total: num(item.totalPrice, item.totalAmount, item.total, item.amount, item.price),
            createdAt: str(item.order?.createdAt, item.createdAt, item.soldAt) || undefined,
            updatedAt: str(item.order?.updatedAt, item.updatedAt) || undefined,
            paidAt: str(item.order?.paidAt, item.paidAt) || undefined,
            refundedAt:
                str(
                    (Array.isArray(item.order?.payments) ? item.order.payments : []).find(
                        (payment: AnyRecord) => payment?.status === "REFUNDED",
                    )?.refundedAt,
                ) || undefined,
            statusHistory: (Array.isArray(item.order?.statusHistory)
                ? item.order.statusHistory
                : []
            ).map((event: AnyRecord) => ({
                status: str(event?.status).toUpperCase(),
                createdAt: str(event?.createdAt) || undefined,
            })),
            buyerName: str(item.buyer?.name, item.customer?.name, item.user?.name) || undefined,
        })),
        earnings: list(data.earnings).map((item: AnyRecord) => ({
            id: str(item.id, item._id),
            title: str(item.title, item.productTitle, item.product?.productTitle, item.description, "Earning"),
            amount: num(item.amount, item.sellerAmount, item.netAmount, item.earning),
            status: str(item.status, "PENDING").toUpperCase(),
            createdAt: str(item.createdAt) || undefined,
        })),
        payoutRequests: list(data.payoutRequests).map((item) => normalizePayoutRequest(item)),
    };
}

export function normalizeAdminSellers(raw: any): {
    sellers: AdminSeller[];
    payoutRequests: PayoutRequest[];
} {
    const data: AnyRecord = raw && typeof raw === "object" ? raw : {};
    const rawSellers = list(raw, data.sellers, data.items, data.data);
    const sellers: AdminSeller[] = [];
    for (const item of rawSellers) {
        const profile = normalizeSellerProfile(item);
        if (!profile) continue;
        const user: AnyRecord = item.user ?? item.owner ?? {};
        const payoutRequests = list(item.payoutRequests).map((p) =>
            normalizePayoutRequest(p, { id: profile.id, shopName: profile.shopName }),
        );
        sellers.push({
            ...profile,
            ownerName: str(user.name, item.ownerName, "—"),
            ownerEmail: str(user.email, item.ownerEmail, "—"),
            ownerImage: str(user.image, user.avatar) || undefined,
            productCount: num(item.productCount, item.productsCount, item.totalProducts),
            totalEarning: num(item.totalEarning, item.totalEarnings),
            pendingPayouts: num(
                item.pendingPayouts,
                payoutRequests.filter((p) => p.status === "PENDING").length,
            ),
            payoutRequests,
        });
    }
    // Payout request alada top-level list-eo ashte pare, abar prottek
    // seller-er bhitoreo — duitai merge kori, id diye dedupe.
    const byId = new Map<string, PayoutRequest>();
    for (const payout of list(data.payoutRequests).map((p) => normalizePayoutRequest(p))) {
        if (payout.id) byId.set(payout.id, payout);
    }
    for (const seller of sellers) {
        for (const payout of seller.payoutRequests) {
            if (payout.id && !byId.has(payout.id)) byId.set(payout.id, payout);
        }
    }
    return { sellers, payoutRequests: [...byId.values()] };
}

// ---- form values + validation (signup / setup / edit — ek-i niyom) ----

export interface SellerFormValues {
    shopName: string;
    phone: string;
    payoutMethod: PayoutMethod;
    bkashNumber: string;
    bankName: string;
    bankAccountName: string;
    bankAccountNumber: string;
    address: string;
    city: string;
    nidNumber: string;
    tradeLicenseNumber: string;
}

export const emptySellerFormValues: SellerFormValues = {
    shopName: "",
    phone: "",
    payoutMethod: "BKASH",
    bkashNumber: "",
    bankName: "",
    bankAccountName: "",
    bankAccountNumber: "",
    address: "",
    city: "",
    nidNumber: "",
    tradeLicenseNumber: "",
};

export function sellerFormValuesFromProfile(profile: SellerProfile): SellerFormValues {
    return {
        shopName: profile.shopName ?? "",
        phone: profile.phone ?? "",
        payoutMethod: profile.payoutMethod,
        bkashNumber: profile.bkashNumber ?? "",
        bankName: profile.bankName ?? "",
        bankAccountName: profile.bankAccountName ?? "",
        bankAccountNumber: profile.bankAccountNumber ?? "",
        address: profile.address ?? "",
        city: profile.city ?? "",
        nidNumber: profile.nidNumber ?? "",
        tradeLicenseNumber: profile.tradeLicenseNumber ?? "",
    };
}

/** NID number thik ache kina — 10/13/17 digit (space/hyphen bad diye). */
export function isValidNidNumber(value: string): boolean {
    const digits = value.replace(/[\s-]/g, "");
    return /^\d{10}$|^\d{13}$|^\d{17}$/.test(digits);
}

export function validateSellerForm(
    values: SellerFormValues,
    options: {
        nidCardFile?: File | null;
        hasNidCard?: boolean;
        tradeLicenseFile?: File | null;
        hasTradeLicenseDoc?: boolean;
    } = {},
): string {
    if (values.shopName.trim().length < 2) return "Please enter your shop name.";
    if (values.phone.replace(/\D/g, "").length < 6) return "Please enter a valid phone number.";
    if (values.payoutMethod === "BKASH" && values.bkashNumber.replace(/\D/g, "").length < 6) {
        return "Please enter your bKash number for payout.";
    }
    if (values.payoutMethod === "BANK") {
        if (!values.bankName.trim()) return "Please enter your bank name.";
        if (!values.bankAccountName.trim()) return "Please enter the bank account name.";
        if (!values.bankAccountNumber.trim()) return "Please enter the bank account number.";
    }
    if (!values.address.trim()) return "Please enter your shop address.";
    if (!values.city.trim()) return "Please enter your city.";
    if (!values.nidNumber.trim()) return "NID number is required to become a seller.";
    if (!isValidNidNumber(values.nidNumber)) {
        return "Please enter a valid NID number (10, 13 or 17 digits).";
    }
    if (!options.hasNidCard && !options.nidCardFile) {
        return "NID card image is required to become a seller. Please upload a photo of your NID card.";
    }
    // Trade license ekhon na dile pore seller settings theke deya
    // jabe, kintu dile number + document dutai lagbe.
    const hasTradeLicenseNumber = Boolean(values.tradeLicenseNumber.trim());
    const hasTradeLicenseDocument = Boolean(
        options.hasTradeLicenseDoc || options.tradeLicenseFile,
    );
    if (hasTradeLicenseNumber !== hasTradeLicenseDocument) {
        return "To become a Verified Seller, both trade license number and document are required. You can add them later from seller settings.";
    }
    return "";
}

export function sellerPayloadFromValues(
    values: SellerFormValues,
    urls: { nidCardUrl?: string; tradeLicenseDocUrl?: string } = {},
): SellerPayload {
    const payload: SellerPayload = {
        shopName: values.shopName.trim(),
        phone: values.phone.trim(),
        payoutMethod: values.payoutMethod,
        address: values.address.trim(),
        city: values.city.trim(),
        nidNumber: values.nidNumber.replace(/[\s-]/g, ""),
    };
    if (values.payoutMethod === "BKASH") {
        payload.bkashNumber = values.bkashNumber.trim();
    } else {
        payload.bankName = values.bankName.trim();
        payload.bankAccountName = values.bankAccountName.trim();
        payload.bankAccountNumber = values.bankAccountNumber.trim();
    }
    if (urls.nidCardUrl) payload.nidCardUrl = urls.nidCardUrl;
    if (values.tradeLicenseNumber.trim()) {
        payload.tradeLicenseNumber = values.tradeLicenseNumber.trim();
    }
    if (urls.tradeLicenseDocUrl) payload.tradeLicenseDocUrl = urls.tradeLicenseDocUrl;
    return payload;
}

export const KYC_LABELS: Record<KycStatus, string> = {
    NOT_SUBMITTED: "Not submitted",
    NID_SUBMITTED: "NID submitted — trade license required",
    PENDING: "Pending",
    VERIFIED: "Verified",
    REJECTED: "Rejected",
};
