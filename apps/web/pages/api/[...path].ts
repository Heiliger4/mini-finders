// Every /api/* request (auth, data, uploads, chat streaming, webhooks, cron) is served
// by the Finders API (packages/api, a NestJS app) running inside this function.
// A Pages Router API route is used because it hands over Node's req/res unchanged,
// which Express, Better Auth, multer and the webhook signature checks rely on.
import type { NextApiRequest, NextApiResponse } from "next";
import { getApiHandler } from "@finders/api";

export const config = {
  api: {
    // Nest parses bodies itself; webhooks need the raw bytes.
    bodyParser: false,
    // Nest finishes the response, not this wrapper.
    externalResolver: true,
    responseLimit: false,
  },
  // Seconds. Chat answers stream for a while. Vercel Hobby caps this at 60.
  maxDuration: 60,
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const api = await getApiHandler();
    api(req, res);
  } catch (err) {
    console.error("[api] failed to start", err);
    if (!res.headersSent) {
      res.status(503).json({ message: "The API could not start. Check DATABASE_URL and the server logs." });
    }
  }
}
