import { Module } from "@nestjs/common";
import { AdminPlansController } from "./admin-plans.controller";
import { BillingController } from "./billing.controller";
import { FeaturesService } from "./features.service";

@Module({
  controllers: [BillingController, AdminPlansController],
  providers: [FeaturesService],
  exports: [FeaturesService],
})
export class BillingModule {}
