import { Global, Injectable, Module, OnApplicationShutdown } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { prisma } from "./prisma";

@Injectable()
class PrismaLifecycle implements OnApplicationShutdown {
  async onApplicationShutdown(signal?: string) {
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "info",
        service: "finders-api",
        message: "closing database connections",
        signal: signal ?? "shutdown",
      }),
    );
    await prisma.$disconnect();
  }
}

@Global()
@Module({
  providers: [PrismaLifecycle, { provide: PrismaClient, useValue: prisma }],
  exports: [PrismaClient],
})
export class PrismaModule {}
