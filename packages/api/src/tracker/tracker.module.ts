import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { TrackerController } from "./tracker.controller";

@Module({
  imports: [BillingModule],
  controllers: [TrackerController],
})
export class TrackerModule {}
