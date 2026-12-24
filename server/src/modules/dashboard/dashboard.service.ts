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
import { bumpCacheVersion } from "../../config/cache";
import { PRODUCT_CACHE_NAMESPACE } from "../product/product.service";

const decimalToNumber = (value: Prisma.Decimal | null | undefined) =>
  value ? Number(value) : 0;

// Customer dashboard: amar product, amar order, amar sales, earning total
const getCustomerDashboard = async (
  userId: string,
  query: Record<string, unknown> = {},
) => {
  const { limit } = getPagination(query, 10);

  const [
    totalProducts,
    activeProducts,
    soldProducts,
    totalOrders,
    totalSales,
    earningAgg,
    pendingEarningAgg,
    availableEarningAgg,
    recentProducts,
    recentOrders,
    recentSales,
    recentEarnings,
  ] = await Promise.all([
    prisma.product.count({ where: { sellerId: userId, isDeleted: false } }),
    prisma.product.count({
      where: { sellerId: userId, isDeleted: false, status: ProductStatus.ACTIVE },
    }),
    prisma.product.count({
      where: { sellerId: userId, isDeleted: false, status: ProductStatus.SOLD },
    }),
    prisma.order.count({ where: { buyerId: userId } }),
    prisma.orderItem.count({
      where: {
        sellerId: userId,
        order: { status: { not: OrderStatus.CANCELLED } },
      },
    }),
    prisma.sellerEarning.aggregate({
      where: { sellerId: userId, status: { not: SellerEarningStatus.CANCELLED } },
      _sum: { grossAmount: true, commissionAmount: true, sellerAmount: true },
    }),
    prisma.sellerEarning.aggregate({
      where: { sellerId: userId, status: SellerEarningStatus.PENDING },
      _sum: { sellerAmount: true },
    }),
    prisma.sellerEarning.aggregate({
      where: { sellerId: userId, status: SellerEarningStatus.AVAILABLE },
      _sum: { sellerAmount: true },
    }),
    prisma.product.findMany({
      where: { sellerId: userId, isDeleted: false },
      orderBy: { createdAt: "desc" },
      take: limit,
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

  return {
    summary: {
      totalProducts,
      activeProducts,
      soldProducts,
      totalOrders,
      totalSales,
      earnings: {
        totalGross: decimalToNumber(earningAgg._sum.grossAmount),
        totalCommission: decimalToNumber(earningAgg._sum.commissionAmount),
        totalEarning: decimalToNumber(earningAgg._sum.sellerAmount),
        pendingEarning: decimalToNumber(pendingEarningAgg._sum.sellerAmount),
        availableEarning: decimalToNumber(availableEarningAgg._sum.sellerAmount),
      },
    },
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
};

// Admin overview: user/product/order/revenue/commission
const getAdminDashboard = async () => {
  const [
    totalUsers,
    totalProducts,
    activeProducts,
    soldProducts,
    totalOrders,
    ordersByStatus,
    revenueAgg,
    commissionAgg,
    recentOrders,
    recentUsers,
  ] = await Promise.all([
    prisma.user.count({ where: { isDeleted: false } }),
    prisma.product.count({ where: { isDeleted: false } }),
    prisma.product.count({
      where: { isDeleted: false, status: ProductStatus.ACTIVE },
    }),
    prisma.product.count({
      where: { isDeleted: false, status: ProductStatus.SOLD },
    }),
    prisma.order.count(),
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
  ]);

  const orderStatusCounts = Object.fromEntries(
    Object.values(OrderStatus).map((orderStatus) => [
      orderStatus,
      ordersByStatus.find((row) => row.status === orderStatus)?._count._all ?? 0,
    ]),
  );

  return {
    summary: {
      totalUsers,
      totalProducts,
      activeProducts,
      soldProducts,
      totalOrders,
      ordersByStatus: orderStatusCounts,
      totalRevenue: decimalToNumber(revenueAgg._sum.amount),
      totalGrossSales: decimalToNumber(commissionAgg._sum.grossAmount),
      totalCommission: decimalToNumber(commissionAgg._sum.commissionAmount),
      totalSellerEarnings: decimalToNumber(commissionAgg._sum.sellerAmount),
    },
    recentOrders,
    recentUsers,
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
) => {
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
    select: { id: true, status: true },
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
    data: { status: targetStatus },
    include: {
      seller: { select: { id: true, name: true, email: true } },
      category: { select: { id: true, name: true } },
    },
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
};
