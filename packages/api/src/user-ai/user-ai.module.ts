import { Module } from "@nestjs/common";
import { UserAiController } from "./user-ai.controller";
import { UserAiService } from "./user-ai.service";

@Module({
  controllers: [UserAiController],
  providers: [UserAiService],
  exports: [UserAiService],
})
export class UserAiModule {}
