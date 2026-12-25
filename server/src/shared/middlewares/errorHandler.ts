import { ErrorRequestHandler } from "express";
import status from "http-status";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { envVars } from "../../config/env";
import { logger } from "../../config/logger";
import { AppError } from "../errors/appError";

type ErrorResponse = {
  success: false;
  message: string;
  errors?: { path: string; message: string }[];
  stack?: string;
};

// NOTE: Express error middleware chinte 4-ta argument lagbei
// (err, req, res, next). 3-arg hole Express eta normal middleware
// mone kore, error kokhono ekhane ashe na.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- 4th arg Express error middleware chinbar jonno lagbei
const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const isDevelopment = envVars.NODE_ENV === "development";

  let statusCode: number = status.INTERNAL_SERVER_ERROR;
  let message = "Internal Server Error";
  let errors: ErrorResponse["errors"];
  let stack: string | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    stack = err.stack;
  } else if (err instanceof ZodError) {
    statusCode = status.BAD_REQUEST;
    message = "Validation failed";
    errors = err.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    stack = err.stack;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    stack = err.stack;
    if (err.code === "P2025") {
      statusCode = status.NOT_FOUND;
      message = "Record not found";
    } else if (err.code === "P2002") {
      statusCode = status.CONFLICT;
      message = "Duplicate value: a record with this value already exists";
    } else if (err.code === "P2003") {
      statusCode = status.BAD_REQUEST;
      message = "Related record not found";
    } else {
      message = isDevelopment ? err.message : "Database error";
    }
  } else if (err instanceof Error && err.name === "MulterError") {
    // File upload error (size/count limit)
    statusCode = status.BAD_REQUEST;
    message =
      (err as Error & { code?: string }).code === "LIMIT_FILE_SIZE"
        ? `File too large. Max ${envVars.MEDIA_MAX_FILE_SIZE_MB}MB per image.`
        : `Upload failed: ${err.message}`;
    stack = err.stack;
  } else if (err instanceof SyntaxError && "body" in err) {
    // Invalid JSON body
    statusCode = status.BAD_REQUEST;
    message = "Invalid JSON in request body";
    stack = err.stack;
  } else if (err instanceof Error) {
    // Better-auth APIError-er moto 4xx error 500 hobe na:
    // status/statusCode thakle setai, message clear thakbe.
    const code =
      (err as Error & { statusCode?: unknown }).statusCode ??
      (err as Error & { status?: unknown }).status;
    if (typeof code === "number" && code >= 400 && code < 500) {
      statusCode = code;
      message = /invalid email/i.test(err.message)
        ? "A valid email is required"
        : err.message;
    } else {
      message = isDevelopment ? err.message : "Internal Server Error";
    }
    stack = err.stack;
  }

  // 5xx hole full log, 4xx hole short log
  if (statusCode >= 500) {
    logger.error(
      `Global Error Handler: ${req.method} ${req.originalUrl} -> ${statusCode}`,
      err,
    );
  } else {
    logger.warn(
      `${req.method} ${req.originalUrl} -> ${statusCode}: ${message}`,
    );
  }

  const errorResponse: ErrorResponse = {
    success: false,
    message,
    ...(errors ? { errors } : {}),
    stack: isDevelopment ? stack : undefined,
  };

  res.status(statusCode).json(errorResponse);
};

export const globalErrorHandler = errorHandler;
