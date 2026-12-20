import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { UserAiModule } from "../user-ai/user-ai.module";
import { KnowledgeController } from "./knowledge.controller";
import { QuillController } from "./quill.controller";

@Module({ imports: [BillingModule, UserAiModule], controllers: [QuillController, KnowledgeController] })
export class QuillModule {}
