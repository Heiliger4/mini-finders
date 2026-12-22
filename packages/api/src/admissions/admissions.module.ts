import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { AdmissionsController } from "./admissions.controller";

@Module({ imports: [BillingModule], controllers: [AdmissionsController] })
export class AdmissionsModule {}
