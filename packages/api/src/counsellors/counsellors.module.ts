import { Module } from "@nestjs/common";
import { CounsellorsController } from "./counsellors.controller";
import { MessagesController } from "./messages.controller";

@Module({ controllers: [CounsellorsController, MessagesController] })
export class CounsellorsModule {}
