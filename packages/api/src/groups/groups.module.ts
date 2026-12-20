import { Module } from "@nestjs/common";
import { StorageModule } from "../storage/storage.module";
import { GroupsController } from "./groups.controller";

@Module({ imports: [StorageModule], controllers: [GroupsController] })
export class GroupsModule {}
