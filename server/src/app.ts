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

const app: Application = express();

app.set("query parser", (str: string) => qs.parse(str));
app.set("view engine", "ejs");
app.set("views", path.resolve(process.cwd(), `src/templates`));

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Security header (helmet): X-Content-Type-Options, X-Frame-Options,
// HSTS production-e, X-Powered-By bondho ityadi.
app.use(helmet());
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

app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: "OK" });
});

app.use("/api/v1", apiRoutes);

app.use(notFound);

app.use(globalErrorHandler);

export { app };
