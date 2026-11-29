import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { AuthModule } from "../auth/auth.module";
import { AdminAuthController } from "./admin-auth.controller";
import { AdminUsersController } from "./admin-users.controller";

@Module({
  imports: [BillingModule, AuthModule],
  controllers: [AdminUsersController, AdminAuthController],
})
export class AdminUsersModule {}
