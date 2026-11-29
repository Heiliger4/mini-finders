import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { ProfessorsController } from "./professors.controller";

@Module({
  imports: [BillingModule],
  controllers: [ProfessorsController],
})
export class ProfessorsModule {}
