import { Module } from "@nestjs/common";
import { ContentModule } from "../content/content.module";
import { BlogsController } from "./blogs.controller";

@Module({
  imports: [ContentModule],
  controllers: [BlogsController],
})
export class BlogsModule {}

