import status from "http-status";
import { Prisma, ProductStatus, Role, SellerStatus } from "@prisma/client";
import { prisma } from "../../database/prisma";
import {
    ICreateProduct,
    IUpdateProduct,
} from "../../interface/product.interface";
import { AppError } from "../../shared/errors/appError";
import {
    buildPaginationMeta,
    getPagination,
} from "../../shared/utils/pagination";
import {
    bumpCacheVersion,
    cacheGet,
    cacheSet,
    getCacheVersion,
} from "../../config/cache";
import { notifyAdmins, notifyUsers } from "../notification/notification.service";

export const PRODUCT_CACHE_NAMESPACE = "products";

const isAdmin = (role?: Role) =>
    role === Role.SUPER_ADMIN || role === Role.CX_ADMIN;

// images column String: array ashle JSON string kore rakhi
// (frontend JSON.stringify(urls) pathay, setai standard format)
const normalizeImages = (images: unknown): string | undefined => {
    if (Array.isArray(images)) return JSON.stringify(images);
    if (typeof images === "string") return images;
    return undefined;
};

const createProduct = async (sellerId: string, payload: ICreateProduct) => {
    // Seller gate: admin chara sobar ACTIVE seller account lagbe
    // (free, kintu NID diye khulte hoy). Suspended seller-o atke jabe.
    const seller = await prisma.user.findUnique({
        where: { id: sellerId },
        select: {
            role: true,
            sellerProfile: { select: { status: true } },
        },
    });
    if (
        !isAdmin(seller?.role) &&
        seller?.sellerProfile?.status !== SellerStatus.ACTIVE
    ) {
        throw new AppError(
            status.FORBIDDEN,
            "Create a free seller account before posting a product.",
        );
    }

    const category = await prisma.category.findFirst({
        where: { id: payload.categoryId, isActive: true },
        select: { id: true },
    });
    if (!category) {
        throw new AppError(status.BAD_REQUEST, "Category not found");
    }

    const data = await prisma.product.create({
        data: {
            productTitle: payload.productTitle,
            description: payload.description,
            categoryId: payload.categoryId,
            thumbnail: payload.thumbnail,
            images: normalizeImages(payload.images) ?? "",
            price: payload.price,
            currency: payload.currency,
            location: payload.location,
            tags: payload.tags ?? [],
            productCondition: payload.productCondition,
            listingType: payload.listingType,
            deliveryDays: payload.deliveryDays,
            quantity: payload.quantity ?? 1,
            // Quantity 0 hole stock out; admin unavailable-o korte parbe
            status:
                payload.status === ProductStatus.UNAVAILABLE
                    ? ProductStatus.UNAVAILABLE
                    : (payload.quantity ?? 1) <= 0
                      ? ProductStatus.OUT_OF_STOCK
                      : ProductStatus.ACTIVE,
            sellerId,
        },
    });

    // Notification + cache bump parallel: DB update sesh, user-ke
    // egular jonno serial-e wait korano hobe na.
    await Promise.all([
      notifyUsers([
        {
            userId: sellerId,
            type: "PRODUCT_POSTED",
            title: "Product posted",
            message: `${data.productTitle} is now listed on Opperd.`,
            link: `/products/${data.id}`,
            dedupeKey: `product:${data.id}:posted:seller`,
        },
      ]),
      notifyAdmins({
        type: "PRODUCT_POSTED",
        title: "New product posted",
        message: `${data.productTitle} was just listed by a seller.`,
        link: "/manage-products",
        dedupeKey: `product:${data.id}:posted`,
      }),
      bumpCacheVersion(PRODUCT_CACHE_NAMESPACE),
    ]);
    return data;
};

// Public list: pagination + whitelist filter + short TTL cache.
// Default-e sudhu ACTIVE product (sold/reserved/banned public-e na),
// kintu sellerId diye nijer product chaile sob status asbe.
const getAllProducts = async (query: Record<string, unknown> = {}) => {
    const { page, limit, skip, take } = getPagination(query, 20);

    const where: Prisma.ProductWhereInput = { isDeleted: false };

    if (typeof query.sellerId === "string" && query.sellerId) {
        where.sellerId = query.sellerId;
    }
    if (typeof query.categoryId === "string" && query.categoryId) {
        where.categoryId = query.categoryId;
    }
    if (
        typeof query.status === "string" &&
        Object.values(ProductStatus).includes(query.status as ProductStatus)
    ) {
        where.status = query.status as ProductStatus;
    } else if (!where.sellerId) {
        where.status = {
            in: [ProductStatus.ACTIVE, ProductStatus.OUT_OF_STOCK],
        };
    }
    if (typeof query.listingType === "string" && query.listingType) {
        where.listingType = query.listingType as Prisma.ProductWhereInput["listingType"];
    }
    if (typeof query.productCondition === "string" && query.productCondition) {
        where.productCondition =
            query.productCondition as Prisma.ProductWhereInput["productCondition"];
    }
    if (query.isFeatured === "true" || query.isFeatured === true) {
        where.isFeatured = true;
    }
    const minPrice = Number(query.minPrice);
    const maxPrice = Number(query.maxPrice);
    if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
        where.price = {
            ...(Number.isFinite(minPrice) ? { gte: minPrice } : {}),
            ...(Number.isFinite(maxPrice) ? { lte: maxPrice } : {}),
        };
    }
    if (typeof query.searchTerm === "string" && query.searchTerm.trim()) {
        const term = query.searchTerm.trim();
        where.OR = [
            { productTitle: { contains: term, mode: "insensitive" } },
            { description: { contains: term, mode: "insensitive" } },
        ];
    }

    // Location set thakle kacher product age: product location ba
    // seller city match korle first, baki pore — hide hoy na.
    const location =
        typeof query.location === "string" ? query.location.trim().slice(0, 80) : "";

    // Cache key: version + filter + page + location. Product change
    // hole version bere purono key invalid hoye jay.
    const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
    const cacheKey = `products:v${version}:${JSON.stringify({ where, page, limit, location: location.toLowerCase() })}`;
    const cached = await cacheGet<{
        data: unknown[];
        meta: ReturnType<typeof buildPaginationMeta>;
    }>(cacheKey);
    if (cached) return cached;

    const include = {
        // List-e seller email lage na (payload + privacy),
        // card-er avatar-er jonno image lage.
        seller: { select: { id: true, name: true, image: true } },
        category: { select: { id: true, name: true } },
    } as const;

    let data;
    let total: number;
    if (location) {
        // Match condition: product location / seller city / seller
        // profile city — case-insensitive contains.
        const matchWhere: Prisma.ProductWhereInput = {
            OR: [
                { location: { contains: location, mode: "insensitive" } },
                { seller: { city: { contains: location, mode: "insensitive" } } },
                {
                    seller: {
                        sellerProfile: {
                            city: { contains: location, mode: "insensitive" },
                        },
                    },
                },
            ],
        };
        const nearWhere: Prisma.ProductWhereInput = { AND: [where, matchWhere] };
        // NOT: matchWhere dile seller city null hole SQL-e puro
        // condition NULL hoye sob row baad pore — tai far condition
        // alada kore null-safe bhabe likhte hoy.
        const notContains = {
            mode: "insensitive" as const,
            not: { contains: location },
        };
        const farWhere: Prisma.ProductWhereInput = {
            AND: [
                where,
                { location: notContains },
                {
                    OR: [
                        { seller: { city: null } },
                        { seller: { city: notContains } },
                    ],
                },
                {
                    OR: [
                        { seller: { sellerProfile: null } },
                        { seller: { sellerProfile: { city: null } } },
                        { seller: { sellerProfile: { city: notContains } } },
                    ],
                },
            ],
        };
        const [nearTotal, totalCount] = await Promise.all([
            prisma.product.count({ where: nearWhere }),
            prisma.product.count({ where }),
        ]);
        total = totalCount;
        // Pagination near+far mile: page slice prothome near theke,
        // near shesh hole far theke baki ongsho.
        const nearSkip = Math.min(skip, nearTotal);
        const nearTake = Math.max(0, Math.min(take, nearTotal - skip));
        const farSkip = Math.max(0, skip - nearTotal);
        const farTake = take - nearTake;
        const [near, far] = await Promise.all([
            nearTake > 0
                ? prisma.product.findMany({
                      where: nearWhere,
                      include,
                      orderBy: { createdAt: "desc" },
                      skip: nearSkip,
                      take: nearTake,
                  })
                : Promise.resolve([]),
            farTake > 0
                ? prisma.product.findMany({
                      where: farWhere,
                      include,
                      orderBy: { createdAt: "desc" },
                      skip: farSkip,
                      take: farTake,
                  })
                : Promise.resolve([]),
        ]);
        data = [...near, ...far];
    } else {
        [data, total] = await Promise.all([
            prisma.product.findMany({
                where,
                include,
                orderBy: { createdAt: "desc" },
                skip,
                take,
            }),
            prisma.product.count({ where }),
        ]);
    }

    // Card-e description-er prothom ongshoi dekhay; full Text
    // prottek item-e pathale list payload onek boro hoy.
    // Full description detail endpoint-ei thake.
    const trimmed = data.map((product) => ({
        ...product,
        description:
            product.description.length > 280
                ? `${product.description.slice(0, 280)}…`
                : product.description,
    }));
    const result = { data: trimmed, meta: buildPaginationMeta(total, page, limit) };
    await cacheSet(cacheKey, result);
    return result;
};

const searchProducts = async (query: Record<string, unknown>) => {
    const { page, limit, skip, take } = getPagination(query, 10);
    const searchTerm =
        typeof query.searchTerm === "string" ? query.searchTerm.trim() : "";

    const where: Prisma.ProductWhereInput = {
        isDeleted: false,
        status: { in: [ProductStatus.ACTIVE, ProductStatus.OUT_OF_STOCK] },
        ...(searchTerm
            ? {
                  OR: [
                      {
                          productTitle: {
                              contains: searchTerm,
                              mode: "insensitive" as const,
                          },
                      },
                      {
                          description: {
                              contains: searchTerm,
                              mode: "insensitive" as const,
                          },
                      },
                  ],
              }
            : {}),
    };

    // Search-o list-er motoi versioned cache: eki term bar bar
    // ele DB-te ILIKE scan hobe na.
    const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
    const cacheKey = `products-search:v${version}:${JSON.stringify({ searchTerm, page, limit })}`;
    const cachedSearch = await cacheGet<{
        data: unknown[];
        meta: ReturnType<typeof buildPaginationMeta>;
    }>(cacheKey);
    if (cachedSearch) return cachedSearch;

    const [data, total] = await Promise.all([
        prisma.product.findMany({
            where,
            select: {
                id: true,
                productTitle: true,
                thumbnail: true,
                images: true,
                price: true,
                currency: true,
                status: true,
                quantity: true,
            },
            take,
            skip,
            orderBy: { createdAt: "desc" },
        }),
        prisma.product.count({ where }),
    ]);

    const result = { data, meta: buildPaginationMeta(total, page, limit) };
    await cacheSet(cacheKey, result, 30);
    return result;
};

const getProductById = async (id: string) => {
    if (!id) {
        throw new AppError(status.BAD_REQUEST, "Product ID is required");
    }

    // Detail page sobcheye beshi hit khay: versioned cache,
    // product update/delete hole version bump-e invalid hoy.
    const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
    const cacheKey = `product:v${version}:${id}`;
    const cached = await cacheGet<Record<string, unknown>>(cacheKey);
    if (cached) return cached;

    const data = await prisma.product.findFirst({
        where: { id, isDeleted: false },
        include: {
            // Detail-e seller email lage (mailto button)
            seller: { select: { id: true, name: true, email: true, image: true } },
            category: { select: { id: true, name: true } },
        },
    });

    if (!data) {
        throw new AppError(status.NOT_FOUND, "Product not found");
    }
    await cacheSet(cacheKey, data, 30);
    return data;
};

// Ownership check: owner nije ba admin chara keu update/delete parbe na
const assertCanModifyProduct = async (
    id: string,
    user: { id: string; role: Role },
) => {
    const product = await prisma.product.findFirst({
        where: { id, isDeleted: false },
        select: { id: true, sellerId: true, status: true, quantity: true },
    });
    if (!product) {
        throw new AppError(status.NOT_FOUND, "Product not found");
    }
    if (product.sellerId !== user.id && !isAdmin(user.role)) {
        throw new AppError(
            status.FORBIDDEN,
            "You can only modify your own products",
        );
    }
    return product;
};

const updateProduct = async (
    id: string,
    user: { id: string; role: Role },
    payload: IUpdateProduct & { isFeatured?: boolean },
) => {
    const existing = await assertCanModifyProduct(id, user);

    // Whitelist: sellerId/isDeleted/id body theke change kora jabe na
    const data: Prisma.ProductUpdateInput = {};
    if (payload.productTitle !== undefined) data.productTitle = payload.productTitle;
    if (payload.description !== undefined) data.description = payload.description;
    if (payload.categoryId !== undefined) {
        data.category = { connect: { id: payload.categoryId } };
    }
    if (payload.thumbnail !== undefined) data.thumbnail = payload.thumbnail;
    if (payload.images !== undefined) {
        data.images = normalizeImages(payload.images);
    }
    if (payload.price !== undefined) data.price = payload.price;
    if (payload.currency !== undefined) data.currency = payload.currency;
    if (payload.location !== undefined) data.location = payload.location;
    if (payload.tags !== undefined) data.tags = payload.tags;
    if (payload.productCondition !== undefined) {
        data.productCondition = payload.productCondition;
    }
    if (payload.listingType !== undefined) data.listingType = payload.listingType;
    if (payload.deliveryDays !== undefined) data.deliveryDays = payload.deliveryDays;
    // Stock control: available (ACTIVE) / not available (UNAVAILABLE)
    // / stock out (OUT_OF_STOCK) + quantity. Quantity 0 = stock out,
    // stock out select korle quantity 0, available korle quantity
    // 0 thakle 1 kore deya hoy jate kena jay.
    let nextQuantity =
        payload.quantity !== undefined
            ? Math.max(0, Math.floor(payload.quantity))
            : existing.quantity;
    let nextStatus = payload.status ?? existing.status;
    if (payload.status !== undefined) {
        // Ban/unban sudhu SUPER_ADMIN: CX_ADMIN stock/edit parbe, ban na.
        if (
            (payload.status === ProductStatus.BANNED ||
                existing.status === ProductStatus.BANNED) &&
            user.role !== Role.SUPER_ADMIN
        ) {
            throw new AppError(
                status.FORBIDDEN,
                "Only Super Admin can ban or unban a product",
            );
        }
        if (payload.status === ProductStatus.OUT_OF_STOCK && payload.quantity === undefined) {
            nextQuantity = 0;
        }
        if (payload.status === ProductStatus.ACTIVE && nextQuantity <= 0) {
            nextQuantity = 1;
        }
    }
    if (payload.quantity !== undefined) {
        if (nextQuantity <= 0 && nextStatus !== ProductStatus.UNAVAILABLE && nextStatus !== ProductStatus.BANNED) {
            nextStatus = ProductStatus.OUT_OF_STOCK;
        } else if (nextQuantity > 0 && nextStatus === ProductStatus.OUT_OF_STOCK) {
            nextStatus = ProductStatus.ACTIVE;
        }
    }
    if (payload.quantity !== undefined || payload.status !== undefined) {
        data.quantity = nextQuantity;
        data.status = nextStatus;
    }
    if (payload.isFeatured !== undefined && isAdmin(user.role)) {
        data.isFeatured = payload.isFeatured;
    }

    const updated = await prisma.product.update({ where: { id }, data });
    await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
    return updated;
};

const deleteProduct = async (id: string, user: { id: string; role: Role }) => {
    const product = await assertCanModifyProduct(id, user);
    // Onner product delete sudhu SUPER_ADMIN; CX_ADMIN na. Owner nijer ta parbe.
    if (product.sellerId !== user.id && user.role !== Role.SUPER_ADMIN) {
        throw new AppError(
            status.FORBIDDEN,
            "Only Super Admin can delete another user's product",
        );
    }

    const data = await prisma.product.update({
        where: { id },
        data: { isDeleted: true, deletedAt: new Date() },
    });
    await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
    return data;
};


// ---- Like (real backend, Instagram style) ----
// Toggle: like thakle unlike, na thakle like. likeCount eki
// transaction-e update hoy, tai count kokhono row-r sathe mismatch na.
const toggleLike = async (userId: string, productId: string) => {
    const product = await prisma.product.findFirst({
        where: { id: productId, isDeleted: false },
        select: { id: true },
    });
    if (!product) throw new AppError(status.NOT_FOUND, "Product not found");

    const existing = await prisma.productLike.findUnique({
        where: { userId_productId: { userId, productId } },
        select: { id: true },
    });

    const [, updated] = await prisma.$transaction([
        existing
            ? prisma.productLike.delete({ where: { id: existing.id } })
            : prisma.productLike.create({ data: { userId, productId } }),
        prisma.product.update({
            where: { id: productId },
            data: { likeCount: existing ? { decrement: 1 } : { increment: 1 } },
            select: { likeCount: true },
        }),
    ]);
    // Negative hote dibo na (purono data mismatch thakleo)
    const likeCount = Math.max(0, updated.likeCount);
    if (updated.likeCount < 0) {
        await prisma.product.update({ where: { id: productId }, data: { likeCount: 0 } });
    }
    return { liked: !existing, likeCount };
};

const getMyLikes = async (userId: string) => {
    const rows = await prisma.productLike.findMany({
        where: { userId },
        select: { productId: true },
        orderBy: { createdAt: "desc" },
        take: 500,
    });
    return rows.map((row) => row.productId);
};

// Click/view track: detail page khulle ekbar count bare.
// Frontend session-e ekbar-i pathay, tai refresh-e fule na.
const recordView = async (productId: string) => {
    const updated = await prisma.product.updateMany({
        where: { id: productId, isDeleted: false },
        data: { viewCount: { increment: 1 } },
    });
    if (updated.count === 0) throw new AppError(status.NOT_FOUND, "Product not found");
    return { ok: true };
};

// ---- Recommendation algorithm ----
// Score = sell*50 + like*10 + ratingAvg*log(1+reviewCount)*8
// + log(1+view)*5 + recency + nearby boost.
// Sell sobcheye boro signal, tarpor like, tarpor click/view.
// Recency: notun product 20 point diye suru, 14 dine ordhek hoye jay
// (exponential decay) — purono popular product-o upore thakte pare,
// notun product-o sujog pay. Location match hole +25 (nearby first).
// DB-side ekta query-te score + sort, tarpor id diye product ene
// score order-e sajano — N+1 nai, index use hoy.
const getRecommended = async (query: Record<string, unknown> = {}) => {
    const limit = Math.min(24, Math.max(1, Number(query.limit) || 12));
    const location =
        typeof query.location === "string" ? query.location.trim().slice(0, 80) : "";
    const categoryId =
        typeof query.categoryId === "string" ? query.categoryId : "";
    const excludeId = typeof query.excludeId === "string" ? query.excludeId : "";

    const version = await getCacheVersion(PRODUCT_CACHE_NAMESPACE);
    const cacheKey = `products-recommended:v${version}:${JSON.stringify({ limit, location: location.toLowerCase(), categoryId, excludeId })}`;
    const cached = await cacheGet<unknown[]>(cacheKey);
    if (cached) return cached;

    const rows = await prisma.$queryRaw<Array<{ id: string; score: number }>>`
        SELECT p."id",
            (
                COALESCE(sales.cnt, 0) * 50
                + p."likeCount" * 10
                + p."ratingAvg" * LN(1 + p."ratingCount") * 8
                + LN(1 + p."viewCount") * 5
                + 20 * EXP(-EXTRACT(EPOCH FROM (NOW() - p."createdAt")) / 86400 / 14)
                + CASE WHEN ${location} <> '' AND p."location" ILIKE '%' || ${location} || '%' THEN 25 ELSE 0 END
                + CASE WHEN ${categoryId} <> '' AND p."categoryId" = ${categoryId} THEN 30 ELSE 0 END
            )::float AS score
        FROM "product" p
        LEFT JOIN (
            SELECT oi."productId", COUNT(*)::int AS cnt
            FROM "order_item" oi
            JOIN "order" o ON o."id" = oi."orderId"
            WHERE o."status" IN ('PAID', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED')
            GROUP BY oi."productId"
        ) sales ON sales."productId" = p."id"
        WHERE p."isDeleted" = false
          AND p."status" = 'ACTIVE'
          AND (${excludeId} = '' OR p."id" <> ${excludeId})
        ORDER BY score DESC, p."createdAt" DESC
        LIMIT ${limit}
    `;
    if (rows.length === 0) return [];

    const products = await prisma.product.findMany({
        where: { id: { in: rows.map((row) => row.id) } },
        include: {
            seller: { select: { id: true, name: true, image: true } },
            category: { select: { id: true, name: true } },
        },
    });
    const byId = new Map(products.map((product) => [product.id, product]));
    const data = rows
        .map((row) => byId.get(row.id))
        .filter(Boolean)
        .map((product) => ({
            ...product!,
            description:
                product!.description.length > 280
                    ? `${product!.description.slice(0, 280)}…`
                    : product!.description,
        }));
    await cacheSet(cacheKey, data, 60);
    return data;
};


// ---- Review (star rating) ----
const recomputeRating = async (productId: string) => {
    const agg = await prisma.productReview.aggregate({
        where: { productId },
        _avg: { rating: true },
        _count: { rating: true },
    });
    const ratingAvg = agg._avg.rating ?? 0;
    const ratingCount = agg._count.rating;
    await prisma.product.update({
        where: { id: productId },
        data: { ratingAvg, ratingCount },
    });
    return { ratingAvg, ratingCount };
};

const getReviews = async (productId: string) => {
    const reviews = await prisma.productReview.findMany({
        where: { productId },
        include: { user: { select: { id: true, name: true, image: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
    });
    return reviews;
};

const upsertReview = async (
    userId: string,
    productId: string,
    payload: { rating?: unknown; text?: unknown },
) => {
    const rating = Number(payload.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new AppError(status.BAD_REQUEST, "Rating must be between 1 and 5");
    }
    const text =
        typeof payload.text === "string" ? payload.text.trim().slice(0, 1000) : "";
    const product = await prisma.product.findFirst({
        where: { id: productId, isDeleted: false },
        select: { id: true, sellerId: true, productTitle: true },
    });
    if (!product) throw new AppError(status.NOT_FOUND, "Product not found");
    if (product.sellerId === userId) {
        throw new AppError(status.FORBIDDEN, "You cannot review your own product");
    }
    const existing = await prisma.productReview.findUnique({
        where: { userId_productId: { userId, productId } },
        select: { id: true },
    });
    const review = await prisma.productReview.upsert({
        where: { userId_productId: { userId, productId } },
        create: { userId, productId, rating, text: text || null },
        update: { rating, text: text || null },
        include: { user: { select: { id: true, name: true, image: true } } },
    });
    const summary = await recomputeRating(productId);
    if (!existing) {
        await notifyUsers([
            {
                userId: product.sellerId,
                type: "PRODUCT_REVIEW",
                title: "New review on your product",
                message: `${product.productTitle} got a ${rating}-star review.`,
                link: `/products/${productId}`,
                dedupeKey: `review:${review.id}`,
            },
        ]).catch(() => undefined);
    }
    return { review, ...summary };
};

const deleteReview = async (
    user: { id: string; role: Role },
    productId: string,
    reviewId: string,
) => {
    const review = await prisma.productReview.findFirst({
        where: { id: reviewId, productId },
        select: { id: true, userId: true },
    });
    if (!review) throw new AppError(status.NOT_FOUND, "Review not found");
    if (review.userId !== user.id && !isAdmin(user.role)) {
        throw new AppError(status.FORBIDDEN, "You can only delete your own review");
    }
    await prisma.productReview.delete({ where: { id: reviewId } });
    const summary = await recomputeRating(productId);
    return { deleted: true, ...summary };
};

// ---- Comment + reply (shudhu detail page) ----
const commentInclude = {
    user: { select: { id: true, name: true, image: true } },
} as const;

const getComments = async (productId: string) => {
    return prisma.productComment.findMany({
        where: { productId, parentId: null },
        include: {
            ...commentInclude,
            replies: {
                include: commentInclude,
                orderBy: { createdAt: "asc" },
            },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
    });
};

const createComment = async (
    userId: string,
    productId: string,
    payload: { text?: unknown; parentId?: unknown },
) => {
    const text =
        typeof payload.text === "string" ? payload.text.trim().slice(0, 1000) : "";
    if (!text) throw new AppError(status.BAD_REQUEST, "Comment cannot be empty");
    const product = await prisma.product.findFirst({
        where: { id: productId, isDeleted: false },
        select: { id: true, sellerId: true, productTitle: true },
    });
    if (!product) throw new AppError(status.NOT_FOUND, "Product not found");

    let parentId: string | null = null;
    let parentAuthorId: string | null = null;
    if (typeof payload.parentId === "string" && payload.parentId) {
        const parent = await prisma.productComment.findFirst({
            where: { id: payload.parentId, productId },
            select: { id: true, parentId: true, userId: true },
        });
        if (!parent) throw new AppError(status.BAD_REQUEST, "Parent comment not found");
        // Reply-r reply-o top comment-er nichei thakbe (ek level)
        parentId = parent.parentId ?? parent.id;
        parentAuthorId = parent.userId;
    }

    const comment = await prisma.productComment.create({
        data: { userId, productId, parentId, text },
        include: commentInclude,
    });

    const notifyTargets = new Set<string>();
    if (product.sellerId !== userId) notifyTargets.add(product.sellerId);
    if (parentAuthorId && parentAuthorId !== userId) notifyTargets.add(parentAuthorId);
    if (notifyTargets.size > 0) {
        await notifyUsers(
            [...notifyTargets].map((targetId) => ({
                userId: targetId,
                type: parentId ? "COMMENT_REPLY" : "PRODUCT_COMMENT",
                title: parentId ? "Reply to your comment" : "New comment on your product",
                message: `${product.productTitle}: ${text.slice(0, 80)}`,
                link: `/products/${productId}`,
                dedupeKey: `comment:${comment.id}:${targetId}`,
            })),
        ).catch(() => undefined);
    }
    return comment;
};

const deleteComment = async (
    user: { id: string; role: Role },
    productId: string,
    commentId: string,
) => {
    const comment = await prisma.productComment.findFirst({
        where: { id: commentId, productId },
        select: { id: true, userId: true },
    });
    if (!comment) throw new AppError(status.NOT_FOUND, "Comment not found");
    if (comment.userId !== user.id && !isAdmin(user.role)) {
        throw new AppError(status.FORBIDDEN, "You can only delete your own comment");
    }
    await prisma.productComment.delete({ where: { id: commentId } });
    return { deleted: true };
};

export const productService = {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    searchProducts,
    toggleLike,
    getMyLikes,
    recordView,
    getRecommended,
    getReviews,
    upsertReview,
    deleteReview,
    getComments,
    createComment,
    deleteComment,
};
