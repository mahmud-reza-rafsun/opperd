import status from "http-status";
import { envVars } from "../../config/env";
import {
  assertCloudinaryConfigured,
  buildOptimizedUrl,
  cloudinaryUpload,
  deleteFileFromCloudinary,
  uploadFileToCloudinary,
} from "../../config/media";
import { AppError } from "../../shared/errors/appError";
import {
  MediaSignInput,
  MediaUploadDeleteInput,
  MediaUploadPresignInput,
} from "../../types/media.type";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

export interface UploadedImage {
  url: string;
  optimizedUrl: string;
  thumbnailUrl: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
}

// Multiple image upload -> Cloudinary. Product post-er jonno
// folder default "opperd/products".
const uploadImages = async (
  files: Express.Multer.File[],
  folder = "opperd/products",
): Promise<{ urls: string[]; images: UploadedImage[] }> => {
  assertCloudinaryConfigured();

  if (!files || files.length === 0) {
    throw new AppError(
      status.BAD_REQUEST,
      "No image file provided. Send multipart form-data with field name 'files'.",
    );
  }
  if (files.length > envVars.MEDIA_MAX_FILES) {
    throw new AppError(
      status.BAD_REQUEST,
      `You can upload up to ${envVars.MEDIA_MAX_FILES} images at a time.`,
    );
  }

  const maxBytes = envVars.MEDIA_MAX_FILE_SIZE_MB * 1024 * 1024;
  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      throw new AppError(
        status.BAD_REQUEST,
        `"${file.originalname}" is not a supported image. Allowed: JPG, PNG, WEBP, GIF, AVIF.`,
      );
    }
    if (file.size > maxBytes) {
      throw new AppError(
        status.BAD_REQUEST,
        `"${file.originalname}" is larger than ${envVars.MEDIA_MAX_FILE_SIZE_MB}MB.`,
      );
    }
  }

  const uploaded: UploadedImage[] = [];
  try {
    // Parallel upload: 6 ta chobi serial-e uthle 6x somoy lagto,
    // ekshathe uthle sobcheye boro tar somoy-i lage.
    const results = await Promise.allSettled(
      files.map((file) =>
        uploadFileToCloudinary(file.buffer, file.originalname, folder),
      ),
    );
    for (const result of results) {
      if (result.status === "fulfilled") {
        const value = result.value;
        uploaded.push({
          url: value.secure_url,
          optimizedUrl: buildOptimizedUrl(value.secure_url, 1200),
          thumbnailUrl: buildOptimizedUrl(value.secure_url, 400),
          publicId: value.public_id,
          width: value.width,
          height: value.height,
          format: value.format,
          bytes: value.bytes,
        });
      }
    }
    const failed = results.find((result) => result.status === "rejected");
    if (failed && failed.status === "rejected") throw failed.reason;
  } catch (error) {
    // All-or-nothing: majhkhane fail hole ager gula muche dao
    await Promise.allSettled(
      uploaded.map((image) =>
        cloudinaryUpload.uploader.destroy(image.publicId),
      ),
    );
    throw error;
  }

  return { urls: uploaded.map((image) => image.url), images: uploaded };
};

const signMedia = async (payload: MediaSignInput) => {
  assertCloudinaryConfigured();
  const { publicId, transformation } = payload;

  const options = transformation ? { transformation } : undefined;

  const url = cloudinaryUpload.url(publicId, options);

  return { url };
};

const createMediaPresign = async (payload: MediaUploadPresignInput) => {
  assertCloudinaryConfigured();
  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign: Record<string, string | number> = { timestamp };

  if (payload.folder) paramsToSign.folder = payload.folder;
  if (payload.publicId) paramsToSign.public_id = payload.publicId;
  if (payload.resourceType && payload.resourceType !== "auto")
    paramsToSign.resource_type = payload.resourceType;

  const resourceType = payload.resourceType || "auto";

  // Unsigned flow: return upload_preset if configured
  if (payload.unsigned) {
    const upload_preset =
      envVars.CLOUDINARY.CLOUDINARY_UPLOAD_PRESET ?? undefined;
    const uploadUrl = `https://api.cloudinary.com/v1_1/${envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

    return {
      uploadUrl,
      upload_preset,
      unsigned: true,
      folder: payload.folder,
      publicId: payload.publicId,
      resourceType: payload.resourceType,
    };
  }

  const signature = cloudinaryUpload.utils.api_sign_request(
    paramsToSign,
    envVars.CLOUDINARY.CLOUDINARY_API_SECRET,
  );

  const uploadUrl = `https://api.cloudinary.com/v1_1/${envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

  return {
    uploadUrl,
    api_key: envVars.CLOUDINARY.CLOUDINARY_API_KEY,
    timestamp,
    signature,
    folder: payload.folder,
    publicId: payload.publicId,
    resourceType: payload.resourceType,
    unsigned: false,
  };
};

const deleteMediaUploads = async (payload: MediaUploadDeleteInput) => {
  assertCloudinaryConfigured();
  const keys = payload.keys ?? [];
  const urls = payload.urls ?? [];

  const deleted: string[] = [];
  const failed: string[] = [];

  for (const key of keys) {
    try {
      // try destroy across possible types
      const tryTypes: Array<"image" | "video" | "raw"> = [
        "image",
        "video",
        "raw",
      ];
      let ok = false;
      for (const t of tryTypes) {
        try {
          const result = await cloudinaryUpload.uploader.destroy(key, {
            resource_type: t,
          });
          if (result?.result === "ok") {
            ok = true;
            break;
          }
        } catch {
          // try next
        }
      }
      if (ok) deleted.push(key);
      else failed.push(key);
    } catch {
      failed.push(key);
    }
  }

  for (const url of urls) {
    try {
      await deleteFileFromCloudinary(url);
      deleted.push(url);
    } catch {
      failed.push(url);
    }
  }

  return { deleted, failed };
};

export const mediaService = {
  uploadImages,
  signMedia,
  createMediaPresign,
  deleteMediaUploads,
};
