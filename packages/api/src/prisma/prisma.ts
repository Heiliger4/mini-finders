import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function datasourceUrl() {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    // Neon's pooled host (…-pooler…) runs PgBouncer in transaction mode, which needs
    // Prisma's pgbouncer mode (no prepared statements).
    if (url.hostname.includes("-pooler") && !url.searchParams.has("pgbouncer")) {
      url.searchParams.set("pgbouncer", "true");
    }
    if (url.hostname.endsWith(".neon.tech") && !url.searchParams.has("sslmode")) {
      url.searchParams.set("sslmode", "require");
    }
    // Each serverless instance holds its own pool, so keep it small on Vercel.
    if (!url.searchParams.has("connection_limit")) {
      url.searchParams.set("connection_limit", process.env.VERCEL ? "3" : "5");
    }
    if (!url.searchParams.has("pool_timeout")) url.searchParams.set("pool_timeout", "20");
    if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "15");
    return url.toString();
  } catch {
    return raw;
  }
}

const base = new PrismaClient({
  datasourceUrl: datasourceUrl(),
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

function transientDbError(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return /Connection reset|Can't reach database|Server has closed the connection|ECONNRESET|P1001|P1017|Closed/i.test(message);
}

export const prisma = base.$extends({
  query: {
    $allModels: {
      async $allOperations({ args, query }) {
        try {
          return await query(args);
        } catch (err) {
          if (!transientDbError(err)) throw err;
          await base.$disconnect().catch(() => undefined);
          await base.$connect();
          return query(args);
        }
      },
    },
  },
}) as unknown as PrismaClient;

globalForPrisma.prisma = prisma;

export async function ensurePrismaConnected(attempts = 8) {
  let lastErr: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
      if (i > 1) console.warn(`[Prisma] connected on attempt ${i}`);
      return;
    } catch (err) {
      lastErr = err;
      const delay = Math.min(1000 * 2 ** (i - 1), 8000);
      console.warn(`[Prisma] connection attempt ${i}/${attempts} failed, retrying in ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  console.error("[Prisma] could not reach the database after retries:", lastErr);
}

