import { BadRequestException, Body, Controller, Delete, Get, Headers, HttpCode, Post, Query, UnauthorizedException } from "@nestjs/common";
import { Public, Roles } from "../../common/decorators";
import { ListingImportService } from "./listing-import.service";

type ImportBody = { rows?: unknown; source?: string };

// Scrape Studio → Import: rows from a file the browser has read (JSON or CSV), sent in
// batches. Each batch is saved as if it had been scraped here.
@Controller("admin/scrape/import")
@Roles("super_admin")
export class ScrapeImportController {
  constructor(private readonly imports: ListingImportService) {}

  @Post()
  @HttpCode(200)
  run(@Body() body: ImportBody) {
    return this.imports.import(body.rows ?? body, { source: body.source });
  }

  // The key Sharkcrawl (or any scraper) sends to POST /api/ingest/scholarships.
  @Get("key")
  key() {
    return this.imports.keyInfo();
  }

  @Post("key")
  newKey() {
    return this.imports.newKey();
  }

  @Delete("key")
  removeKey() {
    return this.imports.removeKey();
  }
}

// For Sharkcrawl and other scrapers: send scraped rows straight into the catalogue.
//   POST /api/ingest/scholarships
//   Authorization: Bearer fik_…   (made in the Scrape Studio → Import → Connect Sharkcrawl)
//   { "source"?: "site.com", "rows": [ { "data": {...}, "sources": ["https://…"] }, … ] }
// Takes every shape the Import button takes, up to 500 rows per call.
@Controller("ingest")
@Public()
export class IngestController {
  constructor(private readonly imports: ListingImportService) {}

  @Post("scholarships")
  @HttpCode(200)
  async ingest(@Headers("authorization") authorization: string | undefined, @Headers("x-api-key") apiKey: string | undefined, @Body() body: ImportBody) {
    await this.allow(authorization, apiKey);
    return { success: true, ...(await this.imports.import(body.rows ?? body, { source: body.source })) };
  }

  // Read only: does the catalogue already have these? Changes nothing.
  //   POST /api/ingest/scholarships/known  { items: [{ url, title, official_website, deadline }, …] }
  //   GET  /api/ingest/scholarships/known?url=…&title=…   (one listing)
  // Each answer: { known, maybe, scholarship_id, title, deadline, match, score, reason }.
  @Post("scholarships/known")
  @HttpCode(200)
  async known(@Headers("authorization") authorization: string | undefined, @Headers("x-api-key") apiKey: string | undefined, @Body() body: unknown) {
    await this.allow(authorization, apiKey);
    return { success: true, ...(await this.imports.known(body)) };
  }

  @Get("scholarships/known")
  async knownOne(
    @Headers("authorization") authorization: string | undefined,
    @Headers("x-api-key") apiKey: string | undefined,
    @Query() query: Record<string, string | undefined>,
  ) {
    await this.allow(authorization, apiKey);
    if (!query.url && !query.title) throw new BadRequestException("Give a url or a title");
    const { results } = await this.imports.known({ items: [query] });
    return { success: true, ...results[0] };
  }

  private async allow(authorization: string | undefined, apiKey: string | undefined) {
    const presented = authorization?.startsWith("Bearer ") ? authorization.slice(7).trim() : apiKey?.trim();
    if (!(await this.imports.verifyKey(presented))) {
      throw new UnauthorizedException("Send the ingest key as Authorization: Bearer fik_… (Scrape Studio → Import → Connect Sharkcrawl)");
    }
  }
}
