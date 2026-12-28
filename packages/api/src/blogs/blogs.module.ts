import { Module } from "@nestjs/common";
import { ContentModule } from "../content/content.module";
import { BlogsController } from "./blogs.controller";
import { HubGuidesController } from "./hub-guides.controller";

@Module({
  imports: [ContentModule],
  controllers: [BlogsController, HubGuidesController],
})
export class BlogsModule {}

