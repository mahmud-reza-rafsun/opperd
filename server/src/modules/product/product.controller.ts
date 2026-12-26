import { Request, Response } from "express";
import { status } from "http-status";
import { productService } from "./product.service";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";

const createProduct = catchAsync(async (req: Request, res: Response) => {
    const sellerId = req.user.id;
    const payload = req.body;

    const data = await productService.createProduct(sellerId, payload);

    sendResponse(res, {
        status: status.CREATED,
        success: true,
        message: `Product created successfully under category`,
        data,
    });
});

const getAllProducts = catchAsync(async (req: Request, res: Response) => {
    const { data, meta } = await productService.getAllProducts(req.query);

    // Public list: CDN/browser short cache
    res.setHeader(
        "Cache-Control",
        "public, max-age=60, stale-while-revalidate=30",
    );
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Products fetched successfully",
        data,
        meta,
    });
});

const searchProducts = catchAsync(async (req: Request, res: Response) => {
    const { data, meta } = await productService.searchProducts(req.query);
    res.setHeader(
        "Cache-Control",
        "public, max-age=30, stale-while-revalidate=30",
    );
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Search results fetched successfully",
        data,
        meta,
    });
});

const getProductById = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = await productService.getProductById(id as string);

    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Product fetched successfully",
        data,
    });
});

const updateProduct = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const payload = req.body;

    const data = await productService.updateProduct(id as string, req.user, payload);

    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Product updated successfully",
        data,
    });
});

const deleteProduct = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;

    const data = await productService.deleteProduct(id as string, req.user);

    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Product deleted successfully",
        data,
    });
});

const toggleLike = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.toggleLike(req.user.id, req.params.id as string);
    sendResponse(res, { status: status.OK, success: true, message: data.liked ? "Liked" : "Unliked", data });
});

const getMyLikes = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.getMyLikes(req.user.id);
    sendResponse(res, { status: status.OK, success: true, message: "My likes fetched", data });
});

const recordView = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.recordView(req.params.id as string);
    sendResponse(res, { status: status.OK, success: true, message: "View recorded", data });
});

const getRecommended = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.getRecommended(req.query);
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=30");
    sendResponse(res, { status: status.OK, success: true, message: "Recommended products fetched", data });
});

const getReviews = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.getReviews(req.params.id as string);
    sendResponse(res, { status: status.OK, success: true, message: "Reviews fetched", data });
});
const upsertReview = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.upsertReview(req.user.id, req.params.id as string, req.body);
    sendResponse(res, { status: status.OK, success: true, message: "Review saved", data });
});
const deleteReview = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.deleteReview(req.user, req.params.id as string, req.params.reviewId as string);
    sendResponse(res, { status: status.OK, success: true, message: "Review deleted", data });
});
const getComments = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.getComments(req.params.id as string);
    sendResponse(res, { status: status.OK, success: true, message: "Comments fetched", data });
});
const createComment = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.createComment(req.user.id, req.params.id as string, req.body);
    sendResponse(res, { status: status.CREATED, success: true, message: "Comment posted", data });
});
const deleteComment = catchAsync(async (req: Request, res: Response) => {
    const data = await productService.deleteComment(req.user, req.params.id as string, req.params.commentId as string);
    sendResponse(res, { status: status.OK, success: true, message: "Comment deleted", data });
});

export const productController = {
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
    deleteComment
};
