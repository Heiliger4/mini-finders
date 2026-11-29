// Entry used by the Next.js app: apps/web/pages/api/[...path].ts hands every /api/*
// request to the Express instance below. The Nest app is built once per warm
// serverless instance and reused across requests.
import type { IncomingMessage, ServerResponse } from "node:http";
import { createNestApp } from "./create-app";

type NodeHandler = (req: IncomingMessage, res: ServerResponse) => void;

const globalForNest = globalThis as unknown as { findersApi?: Promise<NodeHandler> };

async function build(): Promise<NodeHandler> {
  const app = await createNestApp();
  await app.init();
  return app.getHttpAdapter().getInstance() as NodeHandler;
}

export function getApiHandler(): Promise<NodeHandler> {
  if (!globalForNest.findersApi) {
    globalForNest.findersApi = build().catch((err) => {
      // Do not cache a failed boot: the next request tries again.
      globalForNest.findersApi = undefined;
      throw err;
    });
  }
  return globalForNest.findersApi;
}
