import { BadRequestException, Body, Controller, Get, Param, Post } from "@nestjs/common";
import { Roles } from "../../common/decorators";
import { ListingPipeline } from "./listing-pipeline.service";

// Possible duplicates and conflicting facts the pipeline could not settle alone.
// Served by the main API, so reviewing works while the scraper process is off.
@Controller("admin/scrape/review")
@Roles("super_admin")
export class ScrapeReviewController {
  constructor(private readonly pipeline: ListingPipeline) {}

  @Get()
  queue() {
    return this.pipeline.reviewQueue();
  }

  @Post("listings/:id")
  resolveListing(@Param("id") id: string, @Body() body: { action?: string; scholarshipId?: string }) {
    if (body.action !== "same" && body.action !== "new") throw new BadRequestException('action must be "same" or "new"');
    return this.pipeline.resolveListing(id, body.action, body.scholarshipId);
  }

  @Post("conflicts/:id/resolve")
  resolveConflicts(@Param("id") id: string) {
    return this.pipeline.resolveConflicts(id);
  }
}
