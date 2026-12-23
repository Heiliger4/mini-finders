import { withoutProtected } from "../common/public-shapes";
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { Public, Roles } from "../common/decorators";
import { Limit, PUBLIC_CACHE } from "../common/limits";
import { ScholarshipsService } from "./scholarships.service";
import { ContentService } from "../content/content.service";
import { ImagesService } from "../images/images.service";
import { isSuperAdmin } from "../common/roles";
import { authorFor, changedFields, HistoryService, type Staff } from "../communities/history.service";

@Controller("scholarships")
export class ScholarshipsController {
  constructor(
    private readonly scholarships: ScholarshipsService,
    private readonly content: ContentService,
    private readonly images: ImagesService,
    private readonly history: HistoryService,
  ) {}

  @Public()
  @Get()
  @Header("Cache-Control", PUBLIC_CACHE)
  list(@Query() query: Record<string, string>) {
    return this.scholarships.list(query);
  }

  @Public()
  @Get("stats")
  @Header("Cache-Control", PUBLIC_CACHE)
  stats() {
    return this.scholarships.stats();
  }

  @Public()
  @Get("funds")
  @Header("Cache-Control", PUBLIC_CACHE)
  funds() {
    return this.scholarships.funds();
  }

  @Public()
  @Get("country-counts")
  @Header("Cache-Control", PUBLIC_CACHE)
  countryCounts(@Query("names") names?: string) {
    const list = Array.from(new Set((names ?? "").split(",").map((n) => n.trim()).filter(Boolean))).slice(0, 80);
    return this.scholarships.countryCounts(list);
  }

  @Public()
  @Get("facets")
  @Header("Cache-Control", PUBLIC_CACHE)
  facets(@Query("fund") fund?: string) {
    return this.scholarships.facets(fund);
  }

  @Roles("manager")
  @Get("mine")
  mine(@Query() query: Record<string, string>, @Req() req: Staff) {
    return this.scholarships.mine(query.community || !isSuperAdmin(req.roles) ? authorFor(req, query.community) : null, query);
  }

  @Public()
  @Get(":id")
  async byId(@Param("id") id: string, @Req() req: { authUser?: { id: string } }) {
    const row = await this.scholarships.byId(id, req.authUser?.id);
    if (!row) throw new NotFoundException("Scholarship not found");
    return row;
  }

  @Public()
  @Get(":id/related")
  @Header("Cache-Control", PUBLIC_CACHE)
  async related(@Param("id") id: string) {
    const country = await this.scholarships.countryOf(id);
    if (country === undefined) throw new NotFoundException("Scholarship not found");
    return this.scholarships.related(id, country);
  }

  @Roles("manager")
  @Post()
  async create(@Body() { community_id, ...body }: Record<string, unknown>, @Req() req: Staff) {
    const author_id = authorFor(req, community_id);
    const row = await this.scholarships.create({ ...withoutProtected(body), author_id, source_site: "Manual (Manager)" } as never);
    await this.history.add(req, { owner_id: author_id, action: "created", entity: "scholarship", entity_id: row.id, title: row.title });
    return row;
  }

  @Roles("manager")
  @Patch(":id")
  async update(@Param("id") id: string, @Body() { community_id: _, ...body }: Record<string, unknown>, @Req() req: Staff) {
    const before = await this.scholarships.editable(id, req);
    const row = await this.scholarships.update(id, withoutProtected(body) as never);
    const changes = changedFields(before, row, Object.keys(body));
    if (changes) await this.history.add(req, { owner_id: row.author_id, action: "edited", entity: "scholarship", entity_id: id, title: row.title, changes });
    return row;
  }

  @Roles("manager")
  @Delete(":id")
  async remove(@Param("id") id: string, @Req() req: Staff) {
    await this.scholarships.editable(id, req);
    const row = await this.scholarships.remove(id);
    await this.history.add(req, { owner_id: row.author_id, action: "deleted", entity: "scholarship", entity_id: id, title: row.title });
    return row;
  }

  @Public()
  @Limit(30)
  @Post(":id/view")
  view(
    @Param("id") id: string,
    @Body() body: { session_id?: string },
    @Req() req: { authUser?: { id: string } },
  ) {
    return this.scholarships.recordView(id, body?.session_id, req.authUser?.id);
  }

  // These two start an AI job, and anyone can call them: keep each visitor to a few a minute.
  @Public()
  @Limit(5)
  @Post(":id/content")
  contentFor(@Param("id") id: string) {
    return this.content.generate(id);
  }

  @Public()
  @Limit(5)
  @Post(":id/image")
  imageFor(@Param("id") id: string) {
    return this.images.generate(id);
  }
}
