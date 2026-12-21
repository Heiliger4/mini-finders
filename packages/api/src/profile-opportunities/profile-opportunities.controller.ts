import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Header, NotFoundException, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { PROFILE_FIELDS, PROFILE_FORMATS, PROFILE_KINDS, PROFILE_STAGES, PROGRAMME_KINDS } from "@finders/shared";
import { Prisma, PrismaClient, type ProfileOpportunity } from "@prisma/client";
import { Public, Roles } from "../common/decorators";
import { PUBLIC_CACHE } from "../common/limits";
import { isAdmin } from "../common/roles";
import { csv, parsePage, toDate } from "../common/util";
import { authorFor, changedFields, HistoryService, ownsPost, type Staff } from "../communities/history.service";

type Where = Prisma.ProfileOpportunityWhereInput;

const known = (list: readonly { id: string }[], value: unknown) => (Array.isArray(value) ? value : []).filter((v): v is string => list.some((item) => item.id === v));
const text = (value: unknown, max: number) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null);

// Only fields the form has, checked: the link is shown to visitors, so it must be a web address.
function readBody(body: Record<string, unknown>) {
  const url = text(body.url, 2000);
  const title = text(body.title, 200);
  const provider = text(body.provider, 200);
  const summary = text(body.summary, 1200);
  const kind = PROFILE_KINDS.find((k) => k.id === body.kind)?.id;
  if (!title || !provider || !summary || !kind) throw new BadRequestException("Type, title, organisation and summary are required.");
  if (!url || !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(url)) throw new BadRequestException("Enter the full official link, starting with https://");
  return {
    kind,
    title,
    provider,
    summary,
    url,
    helps: text(body.helps, 500),
    details: text(body.details, 12_000),
    stages: known(PROFILE_STAGES, body.stages),
    fields: known(PROFILE_FIELDS, body.fields),
    format: PROFILE_FORMATS.find((f) => f.id === body.format)?.id ?? "online",
    location: text(body.location, 120),
    cost: text(body.cost, 160),
    free: body.free !== false,
    duration: text(body.duration, 120),
    who: text(body.who, 500),
    deadline: toDate(text(body.deadline, 30)),
    published: body.published !== false,
  };
}

type Row = Pick<ProfileOpportunity, "kind" | "stages" | "fields" | "format" | "free">;
const ids = (options: readonly { id: string }[]) => options.map((o) => o.id);
// Something for everyone also suits the stage or department that was picked.
const suits = (list: string[], id: string) => !list.length || list.includes(id);
const GROUPS = {
  kind: { ids: ids(PROFILE_KINDS), has: (r: Row, id: string) => r.kind === id },
  stage: { ids: ids(PROFILE_STAGES), has: (r: Row, id: string) => suits(r.stages, id) },
  field: { ids: ids(PROFILE_FIELDS), has: (r: Row, id: string) => suits(r.fields, id) },
  format: { ids: ids(PROFILE_FORMATS), has: (r: Row, id: string) => r.format === id },
  free: { ids: ["true"], has: (r: Row) => r.free },
};
const GROUP_KEYS = Object.keys(GROUPS) as (keyof typeof GROUPS)[];

@Controller("profile-opportunities")
export class ProfileOpportunitiesController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly history: HistoryService,
  ) {}

  @Public()
  @Get()
  @Header("Cache-Control", PUBLIC_CACHE)
  async list(@Query() query: Record<string, string>) {
    const { page, limit, skip } = parsePage(query.page, query.limit, 12);
    const today = new Date(new Date().toISOString().slice(0, 10));
    const q = query.q?.trim();
    const where: Where = {
      published: true,
      kind: query.set === "programmes" ? { in: PROGRAMME_KINDS } : { notIn: PROGRAMME_KINDS },
      AND: [
        { OR: [{ deadline: null }, { deadline: { gte: today } }] },
        q ? { OR: (["title", "provider", "summary"] as const).map((f) => ({ [f]: { contains: q, mode: "insensitive" as const } })) } : {},
      ],
    };
    // A short, hand-kept list: read it once, then filter and count each choice from the same rows.
    const rows = await this.prisma.profileOpportunity.findMany({ where, orderBy: [{ deadline: { sort: "asc", nulls: "last" } }, { created_at: "desc" }, { title: "asc" }], omit: { author_id: true, details: true } });
    const picked = GROUP_KEYS.map((key) => [key, csv(query[key])] as const);
    const passes = (row: Row, skip?: string) => picked.every(([key, ids]) => key === skip || !ids.length || ids.some((id) => GROUPS[key].has(row, id)));
    const found = rows.filter((row) => passes(row));
    const facets = Object.fromEntries(
      GROUP_KEYS.map((key) => {
        const others = rows.filter((row) => passes(row, key));
        return [key, Object.fromEntries(GROUPS[key].ids.map((id) => [id, others.filter((row) => GROUPS[key].has(row, id)).length]))];
      }),
    );
    return { items: found.slice(skip, skip + limit), count: found.length, page, limit, facets };
  }

  // Admins see everything unless they pick a community. Others see one author's posts.
  @Roles("manager")
  @Get("mine")
  mine(@Req() req: Staff, @Query("community") community?: string) {
    return this.prisma.profileOpportunity.findMany({ where: isAdmin(req.roles) && !community ? {} : { author_id: authorFor(req, community) }, orderBy: { created_at: "desc" } });
  }

  // One opportunity, with a few others of the same type. A closed one keeps its page.
  @Public()
  @Get(":id")
  @Header("Cache-Control", PUBLIC_CACHE)
  async one(@Param("id") id: string) {
    const item = await this.prisma.profileOpportunity.findFirst({ where: { id, published: true }, omit: { author_id: true } });
    if (!item) throw new NotFoundException("Opportunity not found");
    const today = new Date(new Date().toISOString().slice(0, 10));
    const related = await this.prisma.profileOpportunity.findMany({
      where: { published: true, kind: item.kind, id: { not: id }, OR: [{ deadline: null }, { deadline: { gte: today } }] },
      orderBy: [{ deadline: { sort: "asc", nulls: "last" } }, { title: "asc" }],
      take: 3,
      omit: { author_id: true },
    });
    return { ...item, open: !item.deadline || item.deadline >= today, related };
  }

  @Roles("manager")
  @Post()
  async create(@Body() body: Record<string, unknown>, @Req() req: Staff) {
    const author_id = authorFor(req, body.community_id);
    const row = await this.prisma.profileOpportunity.create({ data: { ...readBody(body), author_id } });
    await this.history.add(req, { owner_id: author_id, action: "created", entity: "opportunity", entity_id: row.id, title: row.title });
    return row;
  }

  @Roles("manager")
  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: Staff) {
    const before = await this.editable(id, req);
    const data = readBody(body);
    const row = await this.prisma.profileOpportunity.update({ where: { id }, data });
    const changes = changedFields(before, row, Object.keys(data));
    if (changes) await this.history.add(req, { owner_id: row.author_id, action: "edited", entity: "opportunity", entity_id: id, title: row.title, changes });
    return row;
  }

  @Roles("manager")
  @Delete(":id")
  async remove(@Param("id") id: string, @Req() req: Staff) {
    await this.editable(id, req);
    const row = await this.prisma.profileOpportunity.delete({ where: { id } });
    await this.history.add(req, { owner_id: row.author_id, action: "deleted", entity: "opportunity", entity_id: id, title: row.title });
    return row;
  }

  private async editable(id: string, req: Staff) {
    const row = await this.prisma.profileOpportunity.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    if (!isAdmin(req.roles) && !ownsPost(req, row.author_id)) throw new ForbiddenException();
    return row;
  }
}
