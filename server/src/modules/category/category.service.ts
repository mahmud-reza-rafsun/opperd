import { prisma } from "../../database/prisma";
import { ICreateCategory } from "../../interface/category.interface";
import {
    bumpCacheVersion,
    cacheGet,
    cacheSet,
    getCacheVersion,
} from "../../config/cache";

const CATEGORY_CACHE_NAMESPACE = "categories";


const createCategory = async (payload: ICreateCategory) => {
    const { name, slug, image, parentId } = payload;
    const data = await prisma.category.create({
        data: { name, slug, image, parentId: parentId ?? null },
    });
    await bumpCacheVersion(CATEGORY_CACHE_NAMESPACE);
    return data;
};

const getAllCategories = async () => {
    const version = await getCacheVersion(CATEGORY_CACHE_NAMESPACE);
    const cacheKey = `categories:v${version}:tree`;
    const cached = await cacheGet<unknown[]>(cacheKey);
    if (cached) return cached;

    const data = await prisma.category.findMany({
        where: { parentId: null, isActive: true },
        include: {
            children: {
                where: { isActive: true },
                include: {
                    children: { where: { isActive: true } },
                },
            },
        },
        orderBy: { name: "asc" },
    });
    await cacheSet(cacheKey, data);
    return data;
};

const getCategoryById = async (id: string) => {
    const data = await prisma.category.findUnique({
        where: { id },
        include: {
            parent: { select: { id: true, name: true, slug: true } },
            children: { where: { isActive: true } },
        },
    });
    return data;
};

const getCategoryBySlug = async (slug: string) => {
    const data = await prisma.category.findFirst({
        where: { slug },
        include: {
            parent: { select: { id: true, name: true, slug: true } },
            children: { where: { isActive: true } },
        },
    });
    return data;
};

const updateCategory = async (
    id: string,
    payload: Partial<ICreateCategory> & { isActive?: boolean },
) => {
    const { name, slug, image, parentId, isActive } = payload;
    const data = await prisma.category.update({
        where: { id },
        data: { name, slug, image, parentId, isActive },
    });
    await bumpCacheVersion(CATEGORY_CACHE_NAMESPACE);
    return data;
};

const deleteCategory = async (id: string) => {
    const data = await prisma.category.update({
        where: { id },
        data: { isActive: false },
    });
    await bumpCacheVersion(CATEGORY_CACHE_NAMESPACE);
    return data;
};

export const categoryService = {
    createCategory,
    getAllCategories,
    getCategoryById,
    getCategoryBySlug,
    updateCategory,
    deleteCategory,
};
