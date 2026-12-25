import { NextFunction, Request, Response } from "express";
import { gzip } from "node:zlib";

// Response gzip: product list-er moto boro JSON 70-85% chhoto hoy,
// mobile network-e UI instant lage. Alada package na ene node:zlib.
// Shudhu 1KB-er boro JSON, client gzip chailei.
export const compression = (req: Request, res: Response, next: NextFunction) => {
  const acceptsGzip = String(req.headers["accept-encoding"] ?? "").includes("gzip");
  if (!acceptsGzip) return next();

  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    const raw = JSON.stringify(body);
    if (
      raw.length < 1024 ||
      res.getHeader("Content-Encoding") ||
      res.headersSent
    ) {
      return originalJson(body);
    }
    gzip(raw, (error, compressed) => {
      if (error || res.headersSent) {
        if (!res.headersSent) originalJson(body);
        return;
      }
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Vary", "Accept-Encoding");
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.removeHeader("Content-Length");
      res.end(compressed);
    });
    return res;
  }) as Response["json"];

  next();
};
