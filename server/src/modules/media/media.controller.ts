import { Request, Response } from "express";
import status from "http-status";
import { mediaService } from "./media.service";
import {
  MediaSignInput,
  mediaSignSchema,
  mediaUploadDeleteSchema,
  mediaUploadPresignSchema,
} from "../../types/media.type";
import { catchAsync } from "../../shared/utils/catchAsync";
import { sendResponse } from "../../shared/utils/sendResponse";

const uploadImages = catchAsync(async (req: Request, res: Response) => {
  const filesByField = (req.files ?? {}) as Record<
    string,
    Express.Multer.File[]
  >;
  const files = [
    ...(filesByField.files ?? []),
    ...(filesByField.images ?? []),
    ...(filesByField.file ?? []),
    ...(filesByField.image ?? []),
  ];

  const folder =
    typeof req.body?.folder === "string" && req.body.folder.trim()
      ? req.body.folder.trim()
      : "opperd/products";

  const result = await mediaService.uploadImages(files, folder);

  sendResponse(res, {
    status: status.CREATED,
    success: true,
    message: "Images uploaded successfully",
    data: result,
  });
});

const signMedia = catchAsync(async (req: Request, res: Response) => {
  const publicId = req.params.publicId as string;
  const transformation = (req.query.transformation as string) || undefined;

  const payload = mediaSignSchema.parse({
    publicId,
    transformation,
  }) as MediaSignInput;
  const result = await mediaService.signMedia(payload);

  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Cloudinary URL generated",
    data: result,
  });
});

const createPresign = catchAsync(async (req: Request, res: Response) => {
  const payload = mediaUploadPresignSchema.parse(req.body);
  const result = await mediaService.createMediaPresign(payload);

  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Presigned upload created",
    data: result,
  });
});

const deleteUploads = catchAsync(async (req: Request, res: Response) => {
  const payload = mediaUploadDeleteSchema.parse(req.body);
  const result = await mediaService.deleteMediaUploads(payload);

  sendResponse(res, {
    status: status.OK,
    success: true,
    message: "Uploads deleted",
    data: result,
  });
});

export const mediaController = {
  uploadImages,
  signMedia,
  createPresign,
  deleteUploads,
};
