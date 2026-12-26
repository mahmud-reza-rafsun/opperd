import { Router } from "express";
import { productController } from "./product.controller";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { Role } from "@prisma/client";
import { validateRequest } from "../../shared/middlewares/validateRequest";
import { productValidation } from "../../zod/product.validation";

const router = Router();

// Public routes
router.get("/", productController.getAllProducts);
// search product
router.get("/search", productController.searchProducts);
// Recommendation: sell/like/click score onujayi sajano
router.get("/recommended", productController.getRecommended);
// Nijer like kora product id gula (card-e heart fill dekhano)
router.get(
    "/likes/mine",
    checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER),
    productController.getMyLikes
);
router.get("/:id", productController.getProductById);
// Like toggle — login lagbe, guest hole 401
router.post(
    "/:id/like",
    checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER),
    productController.toggleLike
);
// Click/view count — public, frontend session-e ekbar pathay
router.post("/:id/view", productController.recordView);
// Review: pora public, lekha login lagbe, nijer product-e review na
router.get("/:id/reviews", productController.getReviews);
router.post(
    "/:id/reviews",
    checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER),
    productController.upsertReview
);
router.delete(
    "/:id/reviews/:reviewId",
    checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER),
    productController.deleteReview
);
// Comment + reply: shudhu detail page-e show hoy
router.get("/:id/comments", productController.getComments);
router.post(
    "/:id/comments",
    checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER),
    productController.createComment
);
router.delete(
    "/:id/comments/:commentId",
    checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER),
    productController.deleteComment
);

// Protected routes
router.post(
    "/",
    checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER),
    validateRequest(productValidation.createProductSchema),
    productController.createProduct
);
router.patch(
    "/:id",
    checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER),
    validateRequest(productValidation.updateProductSchema),
    productController.updateProduct
);
router.delete("/:id", checkAuth(Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER), productController.deleteProduct);

export const productRoutes = router;
