import { Injectable, Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class MaintenanceService {
  private readonly log = new Logger(MaintenanceService.name);

  constructor(private readonly prisma: PrismaClient) {}

  // Runs once a day from Vercel Cron (see apps/web/vercel.json → GET /api/cron/maintenance).
  // Closed scholarships are not deleted here: the public lists hide them a month after
  // their deadline (see stillOpen in the scholarships service), and saved lists keep them.
  async cleanup() {
    const blacklist = await this.prisma.tokenBlacklist.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    this.log.log(`Purged ${blacklist.count} expired blacklisted tokens`);
    return { purgedTokens: blacklist.count };
  }
}
