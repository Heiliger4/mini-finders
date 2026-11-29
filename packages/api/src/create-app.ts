import "./common/force-ipv4";
import "./common/load-env";
import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { json, urlencoded, type Request, type Response, type NextFunction } from "express";
import compression from "compression";
import cookieParser from "cookie-parser";
import { toNodeHandler } from "better-auth/node";
import { AppModule } from "./app.module";
import { auth } from "./auth/auth";
import { httpLog } from "./common/http-log";

function isAuthPath(req: Request) {
  const path = req.originalUrl?.split("?")[0] ?? req.url ?? "";
  return path === "/api/auth" || path.startsWith("/api/auth/");
}

export async function createNestApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: process.env.VERCEL ? ["error", "warn", "log"] : undefined,
  });
  const http = app.getHttpAdapter().getInstance();
  http.set("trust proxy", true);
  http.use(httpLog);
  http.disable("x-powered-by");
  http.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });
  // Gzip JSON responses. The chat stream is left alone: buffering it for
  // compression would hold back tokens instead of sending them as they arrive.
  http.use(
    compression({
      threshold: 1024,
      filter: (req, res) =>
        !String(res.getHeader("Content-Type") ?? "").includes("text/event-stream") && compression.filter(req, res),
    }),
  );

  http.use((req: Request, res: Response, next: NextFunction) => {
    const cookie = req.headers.cookie;
    if (typeof cookie === "string" && cookie.toLowerCase().includes("session_data")) {
      req.headers.cookie = cookie
        .split(";")
        .map((part) => part.trim())
        .filter((part) => !part.split("=")[0]?.trim().toLowerCase().includes("session_data"))
        .join("; ");
      res.append(
        "Set-Cookie",
        "better-auth.session_data=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax",
      );
    }
    next();
  });

  // Better Auth needs the raw body and the full `/api/auth/*` path.
  http.all(/^\/api\/auth(?:\/.*)?$/, toNodeHandler(auth));

  http.use(cookieParser());
  http.use((req: Request, res: Response, next: NextFunction) => {
    if (isAuthPath(req)) return next();
    // Keep the exact bytes too: webhook signatures are computed over them.
    json({
      limit: "6mb",
      verify: (request, _res, buffer) => {
        (request as Request & { rawBody?: Buffer }).rawBody = buffer;
      },
    })(req, res, next);
  });
  http.use((req: Request, res: Response, next: NextFunction) => {
    if (isAuthPath(req)) return next();
    urlencoded({ extended: true, limit: "6mb" })(req, res, next);
  });

  app.setGlobalPrefix("api", { exclude: ["/"] });
  const allowedOrigins = Array.from(
    new Set(
      [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://localhost:4000",
        "https://prod-finders.vercel.app",
        "https://prod-finder.vercel.app",
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
        process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
        process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined,
        process.env.CORS_ORIGIN?.replace(/\/+$/, ""),
        process.env.APP_URL?.replace(/\/+$/, ""),
        process.env.BETTER_AUTH_URL?.replace(/\/+$/, ""),
      ].filter(Boolean) as string[],
    ),
  );

  app.enableCors({
    // Only our own sites may call the API with a visitor's cookies. Requests with no
    // Origin header (server to server, curl) are not subject to CORS at all.
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      callback(null, !origin || allowedOrigins.includes(origin));
    },
    credentials: true,
  });

  return app;
}
