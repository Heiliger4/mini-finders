import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { SystemSettingsModule } from "../system-settings/system-settings.module";
import { UserAiModule } from "../user-ai/user-ai.module";
import { ChatController } from "./chat.controller";

@Module({
  imports: [BillingModule, SystemSettingsModule, UserAiModule],
  controllers: [ChatController],
})
export class ChatModule {}
