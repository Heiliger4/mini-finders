import { Module } from "@nestjs/common";
import { BillingModule } from "../billing/billing.module";
import { CounsellorsController } from "./counsellors.controller";
import { MessagesController } from "./messages.controller";

@Module({ imports: [BillingModule], controllers: [CounsellorsController, MessagesController] })
export class CounsellorsModule {}
