import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { SavedController } from "./saved.controller";

@Module({
  imports: [BillingModule],
  controllers: [SavedController],
})
export class SavedModule {}
