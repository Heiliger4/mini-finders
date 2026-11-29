import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const QUIET_ROUTES = new Set(["/api/health", "/api/ready"]);

export function httpLog(req: Request, res: Response, next: NextFunction) {
  const started = process.hrtime.bigint();
  const headerId = req.headers["x-request-id"];
  const requestId = (Array.isArray(headerId) ? headerId[0] : headerId) || randomUUID();
  res.setHeader("x-request-id", requestId);

  res.on("finish", () => {
    const route = (req.originalUrl ?? req.url ?? "").split("?")[0];
    if (QUIET_ROUTES.has(route)) return;
    const duration = Math.round(Number(process.hrtime.bigint() - started) / 1e6);
    const status = res.statusCode;
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: status >= 500 ? "error" : status >= 400 ? "warn" : "info",
        service: "finders-api",
        requestId,
        method: req.method,
        route,
        status,
        duration,
      }),
    );
  });

  next();
}
