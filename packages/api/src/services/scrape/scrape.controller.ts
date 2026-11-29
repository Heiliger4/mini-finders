import { BadRequestException, Body, Controller, Delete, Get, Param, Post } from "@nestjs/common";
import { Roles } from "../../common/decorators";
import { ScrapeService } from "./scrape.service";

@Controller("admin/scrape")
@Roles("super_admin")
export class ScrapeController {
  constructor(private readonly scrape: ScrapeService) {}

  @Get("sites")
  sites() {
    return this.scrape.sites();
  }

  @Post("sites")
  addSite(@Body() body: { name?: string; baseUrl?: string }) {
    if (!body.name?.trim() || !body.baseUrl?.trim()) {
      throw new BadRequestException("name and baseUrl are required");
    }
    return this.scrape.addSite(body.name, body.baseUrl);
  }

  @Delete("sites/:id")
  removeSite(@Param("id") id: string) {
    return this.scrape.removeSite(id);
  }

  @Post("sites/:id/run")
  start(@Param("id") id: string) {
    return this.scrape.start(id);
  }

  @Get("sites/:id/progress")
  progress(@Param("id") id: string) {
    return this.scrape.progress(id);
  }

  @Get("catalogue")
  catalogue() {
    return this.scrape.catalogue();
  }

  @Post("enrich")
  enrich() {
    return this.scrape.enrichMissing();
  }

  @Post("refill")
  refill() {
    return this.scrape.refillThin();
  }

  @Post("catalogue/clear")
  clear(@Body() body: { ids?: string[] }) {
    return this.scrape.clear(body.ids ?? []);
  }

  @Post()
  run(@Body() body: { site?: string }) {
    if (!body.site) throw new BadRequestException("site is required");
    return this.scrape.scrape(body.site);
  }
}
