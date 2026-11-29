// Standalone server (`pnpm --filter @finders/api start:standalone`). On Vercel the same
// app is served from apps/web/pages/api/[...path].ts through serverless.ts instead.
import { createNestApp } from "./create-app";
import { ensurePrismaConnected } from "./prisma/prisma";

async function bootstrap() {
  const app = await createNestApp();
  app.enableShutdownHooks();
  await ensurePrismaConnected();
  await app.listen(Number(process.env.API_PORT || process.env.PORT) || 4000);
}

bootstrap();
