import morgan from "morgan";
import { envVars } from "./env";

// Production-e shudhu error log — prottek request log korle
// serverless function-e extra kaj hoy.
const httpLogger =
  envVars.NODE_ENV === "production"
    ? morgan("combined", { skip: (_req, res) => res.statusCode < 400 })
    : morgan("dev");

const logger = {
  error: (...args: unknown[]) => {
    console.error(`[ERROR] ${new Date().toISOString()}`, ...args);
  },
  info: console.info,
  warn: console.warn,
};

export { httpLogger, logger };
