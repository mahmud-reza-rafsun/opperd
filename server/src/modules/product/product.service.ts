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
        where.status = ProductStatus.ACTIVE;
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
        status: ProductStatus.ACTIVE,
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
        select: { id: true, sellerId: true, status: true },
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
    payload: IUpdateProduct & { status?: ProductStatus; isFeatured?: boolean },
) => {
    await assertCanModifyProduct(id, user);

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
    if (payload.status !== undefined) {
        // BANNED sudhu admin korte parbe
        if (payload.status === ProductStatus.BANNED && !isAdmin(user.role)) {
            throw new AppError(status.FORBIDDEN, "Only admin can ban a product");
        }
        data.status = payload.status;
    }
    if (payload.isFeatured !== undefined && isAdmin(user.role)) {
        data.isFeatured = payload.isFeatured;
    }

    const updated = await prisma.product.update({ where: { id }, data });
    await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
    return updated;
};

const deleteProduct = async (id: string, user: { id: string; role: Role }) => {
    await assertCanModifyProduct(id, user);

    const data = await prisma.product.update({
        where: { id },
        data: { isDeleted: true, deletedAt: new Date() },
    });
    await bumpCacheVersion(PRODUCT_CACHE_NAMESPACE);
    return data;
};

export const productService = {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    searchProducts,
};
