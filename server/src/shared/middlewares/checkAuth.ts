import { NextFunction, Request, Response } from "express";
import status from "http-status";
import { envVars } from "../../config/env";
import { cookieUtils } from "../utils/cookie";
import { jwtUtils } from "../utils/jwt";
import { Role, UserStatus } from "@prisma/client";
import { prisma } from "../../database/prisma";
import { AppError } from "../errors/appError";

export const checkAuth = (...authRoles: Role[]) =>

  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sessionToken = cookieUtils.getCookie(
        req,
        "better-auth.session_token",
      );

      if (sessionToken) {
        const sessionExists = await prisma.session.findFirst({
          where: {
            token: sessionToken,
            expiresAt: {
              gt: new Date(),
            },
          },
          select: {
            expiresAt: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
                image: true,
                status: true,
                isDeleted: true,
                deactivatedAt: true,
                emailVerified: true,
              },
            },
          },
        });
        if (sessionExists && sessionExists.user) {
          const user = sessionExists.user;
          const now = new Date();
          const expiresAt = new Date(sessionExists.expiresAt);
          const createdAt = new Date(sessionExists.createdAt);

          const sessionLifeTime = expiresAt.getTime() - createdAt.getTime();
          const timeRemaining = expiresAt.getTime() - now.getTime();
          const percentRemaining = (timeRemaining / sessionLifeTime) * 100;

          if (percentRemaining < 20) {
            res.setHeader("X-Session-Refresh", "true");
            res.setHeader("X-Session-Expires-At", expiresAt.toISOString());
            res.setHeader("X-Time-Remaining", timeRemaining.toString());
          }
          if (
            user.status === UserStatus.BLOCKED ||
            user.status === UserStatus.DELETED
          ) {
            throw new AppError(
              status.UNAUTHORIZED,
              "Unauthorized access! User is not active.",
            );
          }

          if (user.isDeleted) {
            throw new AppError(
              status.UNAUTHORIZED,
              "Unauthorized access! User is deleted.",
            );
          }

          if (user.deactivatedAt) {
            throw new AppError(
              status.UNAUTHORIZED,
              "Unauthorized access! Account is deactivated. Log in again to reactivate it.",
            );
          }

          // Email verify na hole register-er token/session diye
          // kono authenticated API cholbe na. OTP verify-er por
          // DB-te emailVerified true hole ekই token kaj korbe.
          if (!user.emailVerified) {
            throw new AppError(
              status.FORBIDDEN,
              "Email not verified. Please verify your email first.",
            );
          }

          if (authRoles.length > 0 && !authRoles.includes(user.role)) {


            throw new AppError(
              status.FORBIDDEN,
              "Forbidden access! You do not have permission to access this resource.",
            );
          }

          req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            image: user.image as string,
          };
        }
      }

      const bearerToken = req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.slice("Bearer ".length)
        : undefined;
      const accessToken =
        cookieUtils.getCookie(req, "accessToken") || bearerToken;

      if (!accessToken) {
        // Better-auth session diye already verified hole access token
        // cookie charai cholbe
        if (req.user?.id) {
          return next();
        }
        throw new AppError(
          status.UNAUTHORIZED,
          "Unauthorized access! No access token provided.",
        );
      }

      const verifiedToken = jwtUtils.verifyToken(
        accessToken,
        envVars.ACCESS_TOKEN_SECRET,
      );

      if (!verifiedToken.success) {
        const message = verifiedToken.code === "TOKEN_EXPIRED"
          ? "Unauthorized access! Access token has expired. Please refresh your token."
          : "Unauthorized access! Invalid access token.";
        throw new AppError(status.UNAUTHORIZED, message);
      }

      if (!req.user) {
        // Session cookie diye verified na hole JWT user-ke DB-te
        // miliye dekha hoy: blocked/deleted/deactivated user ba
        // logout-all/deactivate/delete/change-password-er porer
        // purono token (tokenVersion mile na) cholbe na.
        const tokenData = verifiedToken.data!;
        const userId = String(tokenData.userId || tokenData.id || "");
        if (!userId) {
          throw new AppError(
            status.UNAUTHORIZED,
            "Unauthorized access! User information is missing in the token.",
          );
        }

        const dbUser = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            image: true,
            status: true,
            isDeleted: true,
            deactivatedAt: true,
            tokenVersion: true,
            emailVerified: true,
          },
        });

        if (
          !dbUser ||
          dbUser.isDeleted ||
          dbUser.status === UserStatus.DELETED
        ) {
          throw new AppError(
            status.UNAUTHORIZED,
            "Unauthorized access! User is deleted.",
          );
        }
        if (dbUser.status === UserStatus.BLOCKED) {
          throw new AppError(
            status.UNAUTHORIZED,
            "Unauthorized access! User is not active.",
          );
        }
        if (dbUser.deactivatedAt) {
          throw new AppError(
            status.UNAUTHORIZED,
            "Unauthorized access! Account is deactivated. Log in again to reactivate it.",
          );
        }
        if (!dbUser.emailVerified) {
          throw new AppError(
            status.FORBIDDEN,
            "Email not verified. Please verify your email first.",
          );
        }
        if ((tokenData.tokenVersion ?? 0) !== dbUser.tokenVersion) {
          throw new AppError(
            status.UNAUTHORIZED,
            "Unauthorized access! Session has been revoked. Please log in again.",
          );
        }
        if (authRoles.length > 0 && !authRoles.includes(dbUser.role)) {
          throw new AppError(
            status.FORBIDDEN,
            "Forbidden access! You do not have permission to access this resource.",
          );
        }

        req.user = {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          role: dbUser.role,
          image: dbUser.image ?? "",
        };
      }

      if (!req.user?.id) {
        throw new AppError(
          status.UNAUTHORIZED,
          "Unauthorized access! User information is missing in the token.",
        );
      }

      next();
    } catch (error: unknown) {
      next(error);
    }
  };
