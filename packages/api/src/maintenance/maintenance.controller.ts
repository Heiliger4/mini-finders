import { Controller, Get, Headers, UnauthorizedException } from "@nestjs/common";
import { timingSafeEqual } from "node:crypto";
import { Public } from "../common/decorators";
import { MaintenanceService } from "./maintenance.service";

function sameSecret(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

@Controller("cron")
export class MaintenanceController {
  constructor(private readonly maintenance: MaintenanceService) {}

  // Vercel Cron sends `Authorization: Bearer $CRON_SECRET` when CRON_SECRET is set.
  @Public()
  @Get("maintenance")
  run(@Headers("authorization") authorization?: string) {
    const secret = process.env.CRON_SECRET;
    if (!secret || !authorization || !sameSecret(authorization, `Bearer ${secret}`)) {
      throw new UnauthorizedException("Cron secret required");
    }
    return this.maintenance.cleanup();
  }
}
