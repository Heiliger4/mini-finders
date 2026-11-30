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

@Controller("scholarships")
export class ScholarshipsController {
  constructor(
    private readonly scholarships: ScholarshipsService,
    private readonly content: ContentService,
    private readonly images: ImagesService,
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

  @Roles("manager")
  @Get("mine")
  mine(@Query() query: Record<string, string>, @Req() req: { authUser: { id: string }; roles?: string[] }) {
    return this.scholarships.mine(req.authUser.id, req.roles ?? [], query);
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
  create(@Body() body: Record<string, unknown>, @Req() req: { authUser: { id: string } }) {
    return this.scholarships.create({
      ...withoutProtected(body),
      author_id: req.authUser.id,
      source_site: "Manual (Manager)",
    } as never);
  }

  @Roles("manager")
  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: { authUser: { id: string }; roles?: string[] },
  ) {
    await this.scholarships.assertCanEdit(id, req.authUser.id, req.roles);
    return this.scholarships.update(id, withoutProtected(body) as never);
  }

  @Roles("manager")
  @Delete(":id")
  async remove(@Param("id") id: string, @Req() req: { authUser: { id: string }; roles?: string[] }) {
    await this.scholarships.assertCanEdit(id, req.authUser.id, req.roles);
    return this.scholarships.remove(id);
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
