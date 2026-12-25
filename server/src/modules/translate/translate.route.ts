import { Request, Response, Router } from "express";
import { status } from "http-status";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";
import { translateLimiter } from "../../config/rateLimit";
import { translateService } from "./translate.service";

const router = Router();

// Public — product title public content, auth lage na.
// Abuse thamanor jonno alada rate limit + batch/size cap.
router.post(
    "/",
    translateLimiter,
    catchAsync(async (req: Request, res: Response) => {
        const { texts, target } = req.body ?? {};
        if (
            !Array.isArray(texts) ||
            texts.length === 0 ||
            texts.length > 60 ||
            typeof target !== "string" ||
            texts.some((t) => typeof t !== "string" || t.length > 5000) ||
            texts.reduce((sum, t) => sum + t.length, 0) > 30000
        ) {
            return sendResponse(res, {
                status: status.BAD_REQUEST,
                success: false,
                message: "texts (max 60) and target language are required",
                data: null,
            });
        }
        const translations = await translateService.translateBatch(
            texts,
            target,
        );
        sendResponse(res, {
            status: status.OK,
            success: true,
            message: "Translated",
            data: { translations },
        });
    }),
);

export const translateRoutes = router;
