import cookieParser from "cookie-parser";
import express, { Application, Request, Response } from "express";
import helmet from "helmet";
import qs from "qs";
import { cors } from "./config/cors";
import { httpLogger } from "./config/logger";
import { apiRoutes } from "./routes";
import path from "path";
import { notFound } from "./shared/middlewares/notFound";
import { globalErrorHandler } from "./shared/middlewares/errorHandler";
import { globalLimiter } from "./config/rateLimit";
import { compression } from "./config/compression";
import { criticalEnvVars, missingEnvVars } from "./config/env";

const app: Application = express();

app.set("query parser", (str: string) => qs.parse(str));
app.set("view engine", "ejs");
app.set("views", path.resolve(process.cwd(), `src/templates`));

app.set("trust proxy", 1);

// Security header (helmet): X-Content-Type-Options, X-Frame-Options,
// HSTS production-e, X-Powered-By bondho ityadi.
app.use(helmet());
app.use(compression);
app.use(httpLogger);
app.use(cors);
app.use(globalLimiter);
app.use(cookieParser());

// Stripe webhook signature verify-er jonno raw body lagbe,
// tai global JSON parser-er age ei route-e raw parser.
app.use(
  "/api/v1/payments/stripe/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    title: "Welcome to Opperd Official API",
    description:
      "Built with Express - A production-ready Express template with TypeScript, security, and best practices.",
    version: "1.0.0",
    docs: "https://github.com/mahmud-reza-rafsun/opperd",
  });
});

// Keep-warm: /health?db=1 dile DB connection-o warm hoy
// (cold start-er boro ongsho DB connect). Cron theke majhe
// majhe hit korlei dashboard prothom load-e fast hobe.
app.get("/health", async (req: Request, res: Response) => {
  if (req.query.db === "1") {
    try {
      const { prisma } = await import("./database/prisma");
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      return res.status(503).json({ success: false, message: "Database unreachable" });
    }
  }
  const missingCritical = criticalEnvVars.filter((name) =>
    missingEnvVars.includes(name),
  );
  res.status(missingCritical.length ? 503 : 200).json({
    success: missingCritical.length === 0,
    message: missingCritical.length
      ? "Server is not configured yet. Missing environment variables: " +
        missingCritical.join(", ")
      : "OK",
    missingEnv: missingEnvVars,
  });
});

// Critical env (DATABASE_URL, auth secret) na thakle crash noy —
// clear 503, kon env missing seta naam shoho.
app.use("/api/v1", (_req: Request, res: Response, next) => {
  const missingCritical = criticalEnvVars.filter((name) =>
    missingEnvVars.includes(name),
  );
  if (missingCritical.length > 0) {
    return res.status(503).json({
      success: false,
      message:
        "Server is not configured yet. Missing environment variables: " +
        missingCritical.join(", ") +
        ". Registration and login will work once these are set.",
      missingEnv: missingCritical,
    });
  }
  next();
});

app.use("/api/v1", apiRoutes);

app.use(notFound);

app.use(globalErrorHandler);

export { app };
