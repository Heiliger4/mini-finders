import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { StorageModule } from "../storage/storage.module";
import { AuthModule } from "../auth/auth.module";
import { MeController } from "./me.controller";
import { RolesModule } from "../roles/roles.module";

@Module({
  imports: [StorageModule, BillingModule, AuthModule, RolesModule],
  controllers: [MeController],
})
export class MeModule {}
