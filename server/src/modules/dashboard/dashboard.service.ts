import status from "http-status";
import {
  OrderStatus,
  PaymentStatus,
  Prisma,
  ProductStatus,
  Role,
  SellerEarningStatus,
} from "@prisma/client";
import { prisma } from "../../database/prisma";
import { AppError } from "../../shared/errors/appError";
import {
  buildPaginationMeta,
  getPagination,
} from "../../shared/utils/pagination";
import { bumpCacheVersion, cacheGet, cacheSet, getCacheVersion } from "../../config/cache";
import { PRODUCT_CACHE_NAMESPACE } from "../product/product.service";

const decimalToNumber = (value: Prisma.Decimal | null | undefined) =>
  value ? Number(value) : 0;

// Customer dashboard: amar product, amar order, amar sales, earning total
const getCustomerDashboard = async (
  userId: string,
  query: Record<string, unknown> = {},
) => {
  const { limit } = getPagination(query, 10);

  // 20s cache per user: dashboard/profile prottekbar 8-ta DB query
  // chalato. Product/order change-e PRODUCT version bump hoy, tai
  // key bodle fresh data ashe — stale thakbe na.
  const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
  const cacheKey = `customer-dashboard:${userId}:${limit}:v${version}`;
  const cached = await cacheGet<Record<string, unknown>>(cacheKey);
  if (cached) return cached;

  const [
    productCounts,
    totalOrders,
    totalSales,
    earningByStatus,
    recentProducts,
    profile,
    recentOrders,
    recentSales,
    recentEarnings,
  ] = await Promise.all([
    // 3-ta alada count-er bodle ekta groupBy: pool matro 5,
    // 12-ta parallel query queue hoto.
    prisma.product.groupBy({
      by: ["status"],
      where: { sellerId: userId, isDeleted: false },
      _count: { _all: true },
    }),
    prisma.order.count({ where: { buyerId: userId } }),
    prisma.orderItem.count({
      where: {
        sellerId: userId,
        order: { status: { not: OrderStatus.CANCELLED } },
      },
    }),
    prisma.sellerEarning.groupBy({
      by: ["status"],
      where: { sellerId: userId },
      _sum: { grossAmount: true, commissionAmount: true, sellerAmount: true },
    }),
    prisma.product.findMany({
      where: { sellerId: userId, isDeleted: false },
      select: {
        id: true, productTitle: true, price: true, thumbnail: true,
        images: true, status: true, createdAt: true, sellerId: true,
        description: true, location: true, productCondition: true,
        currency: true, quantity: true, likeCount: true,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    // Profile header-er data ekhanei: frontend-er alada /auth/me +
    // /account/settings call lagbe na, dashboard ek call-ei hobe.
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, username: true, bio: true, image: true,
        email: true, role: true, createdAt: true, city: true,
        countryName: true,
      },
    }),
    prisma.order.findMany({
      where: { buyerId: userId },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, productTitle: true, thumbnail: true, images: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.orderItem.findMany({
      where: { sellerId: userId },
      include: {
        order: { select: { id: true, status: true, createdAt: true, paidAt: true } },
        product: { select: { id: true, productTitle: true, thumbnail: true, images: true } },
        earning: true,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.sellerEarning.findMany({
      where: { sellerId: userId },
      include: {
        orderItem: { select: { productTitle: true, productId: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
  ]);

  const countFor = (status: ProductStatus) =>
    productCounts.find((row) => row.status === status)?._count._all ?? 0;
  const earningFor = (status: SellerEarningStatus) =>
    earningByStatus.find((row) => row.status === status);
  const earningRows = earningByStatus.filter(
    (row) => row.status !== SellerEarningStatus.CANCELLED,
  );
  const sumEarning = (
    key: "grossAmount" | "commissionAmount" | "sellerAmount",
  ) =>
    earningRows.reduce(
      (sum, row) => sum + decimalToNumber(row._sum[key]),
      0,
    );

  const result = {
    summary: {
      totalProducts: productCounts.reduce(
        (sum, row) => sum + row._count._all,
        0,
      ),
      activeProducts: countFor(ProductStatus.ACTIVE),
      soldProducts: countFor(ProductStatus.SOLD),
      outOfStockProducts: countFor(ProductStatus.OUT_OF_STOCK),
      unavailableProducts: countFor(ProductStatus.UNAVAILABLE),
      totalOrders,
      totalSales,
      earnings: {
        totalGross: sumEarning("grossAmount"),
        totalCommission: sumEarning("commissionAmount"),
        totalEarning: sumEarning("sellerAmount"),
        pendingEarning: decimalToNumber(
          earningFor(SellerEarningStatus.PENDING)?._sum.sellerAmount,
        ),
        availableEarning: decimalToNumber(
          earningFor(SellerEarningStatus.AVAILABLE)?._sum.sellerAmount,
        ),
      },
    },
    profile,
    products: recentProducts,
    orders: recentOrders,
    sales: recentSales.map((sale) => ({
      id: sale.id,
      orderId: sale.orderId,
      productId: sale.productId,
      productTitle: sale.productTitle,
      thumbnail: sale.product.thumbnail,
      quantity: sale.quantity,
      grossAmount: sale.totalPrice,
      commissionAmount: sale.earning?.commissionAmount ?? null,
      sellerAmount: sale.earning?.sellerAmount ?? null,
      earningStatus: sale.earning?.status ?? null,
      orderStatus: sale.order.status,
      createdAt: sale.createdAt,
    })),
    earnings: recentEarnings,
  };
  await cacheSet(cacheKey, result, 20);
  return result;
};

// Admin overview: user/product/order/revenue/commission
// Full-table count/aggregate: 30s cache, admin refresh-e DB chap na.
const getAdminDashboard = async () => {
  const cached = await cacheGet<Record<string, unknown>>("admin-dashboard:v2");
  if (cached) return cached;
  const result = await buildAdminDashboard();
  await cacheSet("admin-dashboard:v2", result, 30);
  return result;
};

const buildAdminDashboard = async () => {
  // Age 14-ta parallel query pool(5)-e queue hoto. Ekhon product
  // status groupBy ekta, order count groupBy theke — mot 8 query.
  const [
    totalUsers,
    productByStatus,
    soldQuantityAgg,
    ordersByStatus,
    revenueAgg,
    commissionAgg,
    recentOrders,
    recentUsers,
    pendingProducts,
  ] = await Promise.all([
    prisma.user.count({ where: { isDeleted: false } }),
    prisma.product.groupBy({
      by: ["status"],
      where: { isDeleted: false },
      _count: { _all: true },
      _sum: { quantity: true },
    }),
    prisma.orderItem.aggregate({
      where: {
        order: {
          status: {
            in: [
              OrderStatus.PAID,
              OrderStatus.PROCESSING,
              OrderStatus.SHIPPED,
              OrderStatus.OUT_FOR_DELIVERY,
              OrderStatus.DELIVERED,
              OrderStatus.COMPLETED,
            ],
          },
        },
      },
      _sum: { quantity: true },
    }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.payment.aggregate({
      where: { status: PaymentStatus.COMPLETED },
      _sum: { amount: true },
    }),
    prisma.sellerEarning.aggregate({
      where: { status: { not: SellerEarningStatus.CANCELLED } },
      _sum: { grossAmount: true, commissionAmount: true, sellerAmount: true },
    }),
    prisma.order.findMany({
      include: {
        buyer: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            product: {
              select: { id: true, productTitle: true, thumbnail: true, images: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.user.findMany({
      where: { isDeleted: false },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    // Approval waiting list ekhanei: frontend-er alada
    // /admin/products?limit=100 + /admin/users?limit=100 lagbe na.
    prisma.product.findMany({
      where: { isDeleted: false, status: ProductStatus.DRAFT },
      select: {
        id: true, productTitle: true, price: true, thumbnail: true,
        images: true, status: true, createdAt: true, sellerId: true,
        description: true, location: true, productCondition: true,
        currency: true, quantity: true, likeCount: true,
        seller: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const productCountFor = (status: ProductStatus) =>
    productByStatus.find((row) => row.status === status)?._count._all ?? 0;
  const orderStatusCounts = Object.fromEntries(
    Object.values(OrderStatus).map((orderStatus) => [
      orderStatus,
      ordersByStatus.find((row) => row.status === orderStatus)?._count._all ?? 0,
    ]),
  );

  return {
    summary: {
      totalUsers,
      totalProducts: productByStatus.reduce((sum, row) => sum + row._count._all, 0),
      activeProducts: productCountFor(ProductStatus.ACTIVE),
      soldProducts: productCountFor(ProductStatus.SOLD),
      outOfStockProducts: productCountFor(ProductStatus.OUT_OF_STOCK),
      unavailableProducts: productCountFor(ProductStatus.UNAVAILABLE),
      totalStockQuantity: productByStatus.reduce(
        (sum, row) => sum + (row._sum.quantity ?? 0),
        0,
      ),
      totalSoldQuantity: soldQuantityAgg._sum.quantity ?? 0,
      pendingOrders: orderStatusCounts[OrderStatus.PENDING] ?? 0,
      totalOrders: ordersByStatus.reduce((sum, row) => sum + row._count._all, 0),
      ordersByStatus: orderStatusCounts,
      totalRevenue: decimalToNumber(revenueAgg._sum.amount),
      totalGrossSales: decimalToNumber(commissionAgg._sum.grossAmount),
      totalCommission: decimalToNumber(commissionAgg._sum.commissionAmount),
      totalSellerEarnings: decimalToNumber(commissionAgg._sum.sellerAmount),
    },
    recentOrders,
    recentUsers,
    pendingProducts,
  };
};

const getAdminUsers = async (query: Record<string, unknown> = {}) => {
  const { page, limit, skip, take } = getPagination(query, 20);
  const where: Prisma.UserWhereInput = { isDeleted: false };

  if (
    typeof query.role === "string" &&
    Object.values(Role).includes(query.role as Role)
  ) {
    where.role = query.role as Role;
  }
  if (typeof query.searchTerm === "string" && query.searchTerm.trim()) {
    const term = query.searchTerm.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { email: { contains: term, mode: "insensitive" } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        emailVerified: true,
        image: true,
        city: true,
        countryName: true,
        createdAt: true,
        _count: { select: { products: true, orders: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.user.count({ where }),
  ]);

  return { data, meta: buildPaginationMeta(total, page, limit) };
};

const getAdminProducts = async (query: Record<string, unknown> = {}) => {
  const { page, limit, skip, take } = getPagination(query, 20);
  const where: Prisma.ProductWhereInput = { isDeleted: false };

  if (
    typeof query.status === "string" &&
    Object.values(ProductStatus).includes(query.status as ProductStatus)
  ) {
    where.status = query.status as ProductStatus;
  }
  if (typeof query.categoryId === "string" && query.categoryId) {
    where.categoryId = query.categoryId;
  }
  if (typeof query.searchTerm === "string" && query.searchTerm.trim()) {
    const term = query.searchTerm.trim();
    where.OR = [
      { productTitle: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        seller: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.product.count({ where }),
  ]);

  return { data, meta: buildPaginationMeta(total, page, limit) };
};

// Product approve: default ACTIVE. Body-te status BANNED dile reject/ban.
// ProductStatus enum-e PENDING nai, tai DRAFT = pending review hishebe
// dhora jay, approve mane ACTIVE.
const approveProduct = async (
  id: string,
  payload: { status?: ProductStatus } = {},
  actorRole?: Role,
) => {
  // Ban sudhu SUPER_ADMIN; CX_ADMIN approve (ACTIVE) korte parbe.
  if (payload.status === ProductStatus.BANNED && actorRole !== Role.SUPER_ADMIN) {
    throw new AppError(
      status.FORBIDDEN,
      "Only Super Admin can ban a product",
    );
  }
  const targetStatus = payload.status ?? ProductStatus.ACTIVE;
  if (
    targetStatus !== ProductStatus.ACTIVE &&
    targetStatus !== ProductStatus.BANNED
  ) {
    throw new AppError(
      status.BAD_REQUEST,
      "Approve status must be ACTIVE or BANNED",
    );
  }

  const product = await prisma.product.findFirst({
    where: { id, isDeleted: false },
    select: { id: true, status: true, quantity: true },
  });
  if (!product) {
    throw new AppError(status.NOT_FOUND, "Product not found");
  }
  if (
    targetStatus === ProductStatus.ACTIVE &&
    (product.status === ProductStatus.SOLD ||
      product.status === ProductStatus.RESERVED)
  ) {
    throw new AppError(
      status.CONFLICT,
      `Cannot approve a ${product.status} product`,
    );
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      status: targetStatus,
      ...(targetStatus === ProductStatus.ACTIVE && product.quantity <= 0
        ? { quantity: 1 }
        : {}),
    },
    include: {
      seller: { select: { id: true, name: true, email: true } },
      category: { select: { id: true, name: true } },
    },
  });

  await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
  return updated;
};

// Role bodlano sudhu SUPER_ADMIN (route-e enforce). Nijer role nije
// bodlano jabe na, jate bhul kore super access hariye na jay.
const updateUserRole = async (
  actorId: string,
  targetId: string,
  role: Role,
) => {
  if (actorId === targetId) {
    throw new AppError(
      status.FORBIDDEN,
      "You cannot change your own role",
    );
  }
  const target = await prisma.user.findFirst({
    where: { id: targetId, isDeleted: false },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!target) {
    throw new AppError(status.NOT_FOUND, "User not found");
  }
  const updated = await prisma.user.update({
    where: { id: targetId },
    data: { role },
    select: { id: true, name: true, email: true, role: true, status: true },
  });
  await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
  return updated;
};

export const dashboardService = {
  getCustomerDashboard,
  getAdminDashboard,
  getAdminUsers,
  getAdminProducts,
  approveProduct,
  updateUserRole,
};
