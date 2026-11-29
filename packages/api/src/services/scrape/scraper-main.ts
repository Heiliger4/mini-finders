import "../../common/force-ipv4";
import "../../common/load-env";
import { NestFactory } from "@nestjs/core";
import { ensurePrismaConnected } from "../../prisma/prisma";
import { ScraperAppModule } from "./scraper-app.module";

async function bootstrap() {
  const app = await NestFactory.create(ScraperAppModule);
  app.enableShutdownHooks();
  app.setGlobalPrefix("api", { exclude: ["/"] });
  await ensurePrismaConnected();
  const port = Number(process.env.SCRAPER_PORT) || 4020;
  const host = process.env.SCRAPER_BIND || "127.0.0.1";
  await app.listen(port, host);
}

bootstrap();
