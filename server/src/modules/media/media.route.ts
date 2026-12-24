import { Router } from "express";
import multer from "multer";
import { Role } from "@prisma/client";
import { checkAuth } from "../../shared/middlewares/checkAuth";
import { envVars } from "../../config/env";
import { uploadLimiter } from "../../config/rateLimit";
import { mediaController } from "./media.controller";

const router = Router();

const allRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN, Role.CUSTOMER] as const;
const adminRoles = [Role.SUPER_ADMIN, Role.CX_ADMIN] as const;

// Memory storage: file buffer soja Cloudinary-te jay, disk-e pore na.
// Size/type validation service-eo ache, ekhane multer limit first gate.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: envVars.MEDIA_MAX_FILE_SIZE_MB * 1024 * 1024,
    files: envVars.MEDIA_MAX_FILES,
  },
});

// Product image upload: multipart form-data, field "files"
// (frontend ei name pathay; "images"/"file"/"image"-o accept kori)
router.post(
  "/upload",
  checkAuth(...allRoles),
  uploadLimiter,
  upload.fields([
    { name: "files", maxCount: envVars.MEDIA_MAX_FILES },
    { name: "images", maxCount: envVars.MEDIA_MAX_FILES },
    { name: "file", maxCount: envVars.MEDIA_MAX_FILES },
    { name: "image", maxCount: 1 },
  ]),
  mediaController.uploadImages,
);

router.get(
  "/:publicId/transform",
  checkAuth(...allRoles),
  mediaController.signMedia,
);
router.post(
  "/upload/presign",
  checkAuth(...allRoles),
  uploadLimiter,
  mediaController.createPresign,
);
router.post(
  "/upload/delete",
  checkAuth(...adminRoles),
  mediaController.deleteUploads,
);

export const mediaRoutes = router;
