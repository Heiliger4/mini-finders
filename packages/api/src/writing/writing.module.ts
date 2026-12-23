import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { UserAiModule } from "../user-ai/user-ai.module";
import { DriveService } from "./drive.service";
import { WritingQuestionsController } from "./questions.controller";
import { DriveCallbackController, WritingController } from "./writing.controller";

@Module({ imports: [BillingModule, UserAiModule], controllers: [WritingController, DriveCallbackController, WritingQuestionsController], providers: [DriveService] })
export class WritingModule {}
