import { Module } from "@nestjs/common";
import { ContentModule } from "../../content/content.module";
import { ImagesModule } from "../../images/images.module";
import { ScholarshipsModule } from "../../scholarships/scholarships.module";
import { SystemSettingsModule } from "../../system-settings/system-settings.module";
import { ScrapeController } from "./scrape.controller";
import { ScrapeService } from "./scrape.service";
import { ListingPipeline } from "./listing-pipeline.service";

@Module({
  imports: [ScholarshipsModule, SystemSettingsModule, ContentModule, ImagesModule],
  controllers: [ScrapeController],
  providers: [ScrapeService, ListingPipeline],
})
export class ScrapeModule {}
