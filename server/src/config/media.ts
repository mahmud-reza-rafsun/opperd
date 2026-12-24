import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import status from "http-status";
import { envVars } from "./env";
import { AppError } from "../shared/errors/appError";

cloudinary.config({
  cloud_name: envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME,
  api_key: envVars.CLOUDINARY.CLOUDINARY_API_KEY,
  api_secret: envVars.CLOUDINARY.CLOUDINARY_API_SECRET,
  secure: true,
});

// Env set na thakle ba .env.example-er placeholder thakle configured na.
// Tokhon upload fake success na diye clear error dibe.
const isPlaceholder = (value: string) =>
  !value || value.startsWith("your_") || value.startsWith("your-");

export const isCloudinaryConfigured = () =>
  !isPlaceholder(envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME) &&
  !isPlaceholder(envVars.CLOUDINARY.CLOUDINARY_API_KEY) &&
  !isPlaceholder(envVars.CLOUDINARY.CLOUDINARY_API_SECRET);

export const assertCloudinaryConfigured = () => {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      status.INTERNAL_SERVER_ERROR,
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in server .env.",
    );
  }
};

// Optimized delivery URL: f_auto (browser onujayi format), q_auto
// (quality auto), width limit. Original URL-o store thake.
export const buildOptimizedUrl = (secureUrl: string, width = 1200) =>
  secureUrl.replace(
    "/image/upload/",
    `/image/upload/f_auto,q_auto,w_${width},c_limit/`,
  );

export const uploadFileToCloudinary = async (
  buffer: Buffer,
  fileName: string,
  folderName?: string,
): Promise<UploadApiResponse> => {
  assertCloudinaryConfigured();

  if (!buffer || !fileName) {
    throw new AppError(
      status.BAD_REQUEST,
      "File buffer and file name are required for upload",
    );
  }

  const extension = fileName.split(".").pop()?.toLocaleLowerCase();

  const fileNameWithoutExtension = fileName
    .split(".")
    .slice(0, -1)
    .join(".")
    .toLowerCase()
    .replace(/\s+/g, "-")
    // eslint-disable-next-line no-useless-escape
    .replace(/[^a-z0-9\-]/g, "");

  const uniqueName =
    Math.random().toString(36).substring(2) +
    "-" +
    Date.now() +
    "-" +
    fileNameWithoutExtension;

  const defaultFolder =
    extension === "pdf" ? "pdfs" : extension === "mp4" ? "videos" : "images";
  // Folder sanitize: sudhu letter/number/dash/underscore/slash
  const safeFolder = (folderName ?? `app/${defaultFolder}`)
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/^\/+|\/+$/g, "");

  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          resource_type: "auto",
          public_id: uniqueName,
          folder: safeFolder,
        },
        (error, result) => {
          if (error) {
            console.error("Cloudinary upload error:", error.message);
            return reject(
              new AppError(
                status.INTERNAL_SERVER_ERROR,
                "Failed to upload file to Cloudinary. Check Cloudinary credentials.",
              ),
            );
          }
          resolve(result as UploadApiResponse);
        },
      )
      .end(buffer);
  });
};

export const deleteFileFromCloudinary = async (url: string) => {
  try {
    const regex = /\/v\d+\/(.+?)(?:\.[a-zA-Z0-9]+)+$/;

    const match = url.match(regex);

    if (match && match[1]) {
      const publicId = match[1];

      // try several resource types to ensure deletion for image/video/raw
      const tryTypes: Array<"image" | "video" | "raw"> = [
        "image",
        "video",
        "raw",
      ];

      for (const t of tryTypes) {
        try {
          await cloudinary.uploader.destroy(publicId, { resource_type: t });
        } catch {
          // continue trying other types
        }
      }

      console.log(`File ${publicId} deleted from cloudinary`);
    }
  } catch (error) {
    console.error("Error deleting file from Cloudinary:", error);
    throw new AppError(
      status.INTERNAL_SERVER_ERROR,
      "Failed to delete file from Cloudinary",
    );
  }
};

export const cloudinaryUpload = cloudinary;
