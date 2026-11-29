import { Module } from "@nestjs/common";
import { ScholarshipsModule } from "../../scholarships/scholarships.module";
import { SystemSettingsModule } from "../../system-settings/system-settings.module";
import { IngestController, ScrapeImportController } from "./listing-import.controller";
import { ListingImportService } from "./listing-import.service";
import { ListingPipeline } from "./listing-pipeline.service";
import { ScrapeProxyController } from "./scrape-proxy.controller";
import { ScrapeReviewController } from "./scrape-review.controller";
import { ScraperConnection } from "./scraper-connection";
import { ScraperConnectionController } from "./scraper-connection.controller";

@Module({
  imports: [ScholarshipsModule, SystemSettingsModule],
  // ScrapeImportController comes before ScrapeProxyController so admin/scrape/import is not
  // taken by the proxy's routes.
  controllers: [ScrapeReviewController, ScrapeImportController, IngestController, ScrapeProxyController, ScraperConnectionController],
  providers: [ListingPipeline, ScraperConnection, ListingImportService],
})
export class ScrapeProxyModule {}
