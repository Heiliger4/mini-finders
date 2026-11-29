import { Module } from "@nestjs/common";
import { ContentModule } from "../content/content.module";
import { ImagesModule } from "../images/images.module";
import { ScholarshipsController } from "./scholarships.controller";
import { ScholarshipsService } from "./scholarships.service";

@Module({
  imports: [ContentModule, ImagesModule],
  controllers: [ScholarshipsController],
  providers: [ScholarshipsService],
  exports: [ScholarshipsService],
})
export class ScholarshipsModule {}
