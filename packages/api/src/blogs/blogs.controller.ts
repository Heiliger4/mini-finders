import { PUBLIC_CACHE } from "../common/limits";
import { PUBLIC_AUTHOR, withoutProtected } from "../common/public-shapes";
import { isAdmin } from "../common/roles";
import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Header,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { FUND_SLUGS, fundsOfGuide, MAX_GUIDE_VIDEOS } from "@finders/shared";
import { Public, Roles } from "../common/decorators";
import { csv, parsePage, slugify } from "../common/util";
import { readVideos } from "../common/youtube";
import { ContentService } from "../content/content.service";
import { authorFor, changedFields, HistoryService, ownsPost, type Staff } from "../communities/history.service";

const pickFunds = (value: unknown) => {
  const funds = Array.isArray(value) ? value.filter((f): f is string => FUND_SLUGS.includes(f as string)) : [];
  return funds.length ? funds : null;
};

const textMatch = (q?: string): Prisma.BlogPostWhereInput =>
  q ? { OR: (["title", "excerpt", "content"] as const).map((field) => ({ [field]: { contains: q, mode: "insensitive" } })) } : {};

@Controller()
export class BlogsController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly contentService: ContentService,
    private readonly history: HistoryService,
  ) {}

  @Public()
  @Get("blogs")
  @Header("Cache-Control", PUBLIC_CACHE)
  async list(
    @Query("q") q?: string,
    @Query("category") category?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("sort") sort?: string,
    @Query("fund") fund?: string,
  ) {
    const p = parsePage(page, limit, 9);
    const funds = csv(fund);
    const categories = csv(category);
    const where = {
      published: true,
      AND: [
        textMatch(q),
        categories.length ? { category: { in: categories } } : {},
        // "general": guides that are not about one fund.
        funds.length ? { OR: [{ funds: { hasSome: funds } }, ...(funds.includes("general") ? [{ funds: { isEmpty: true } }] : [])] } : {},
      ],
    };
    const orderBy =
      sort === "title" ? { title: "asc" as const } : sort === "oldest" ? { created_at: "asc" as const } : { created_at: "desc" as const };
    const [items, count] = await this.prisma.$transaction([
      this.prisma.blogPost.findMany({
        where,
        orderBy,
        skip: p.skip,
        take: p.limit,
        // Cards show the title and excerpt; the article body is only needed on its own page.
        omit: { content: true, videos: true },
        include: { author: PUBLIC_AUTHOR },
      }),
      this.prisma.blogPost.count({ where }),
    ]);
    return { items, count, page: p.page, limit: p.limit };
  }

  // How many guides each filter choice would show, given the choices in the other group.
  @Public()
  @Get("blogs/facets")
  @Header("Cache-Control", PUBLIC_CACHE)
  async facets(@Query("q") q?: string, @Query("category") category?: string, @Query("fund") fund?: string) {
    const rows = await this.prisma.blogPost.findMany({ where: { published: true, ...textMatch(q) }, select: { category: true, funds: true } });
    const [categories, funds] = [csv(category), csv(fund)];
    const out = { category: {} as Record<string, number>, fund: {} as Record<string, number> };
    for (const row of rows) {
      const about = row.funds.length ? row.funds : ["general"];
      if (!funds.length || about.some((f) => funds.includes(f))) out.category[row.category] = (out.category[row.category] ?? 0) + 1;
      if (!categories.length || categories.includes(row.category)) for (const f of about) out.fund[f] = (out.fund[f] ?? 0) + 1;
    }
    return out;
  }

  @Public()
  @Get("blogs/:slug")
  async bySlug(@Param("slug") slug: string) {
    const row = await this.prisma.blogPost.findFirst({
      where: { slug, published: true },
      include: { author: PUBLIC_AUTHOR },
    });
    if (!row) throw new NotFoundException("Guide not found");
    return row;
  }

  @Public()
  @Get("blogs/:slug/related")
  @Header("Cache-Control", PUBLIC_CACHE)
  async related(@Param("slug") slug: string) {
    const row = await this.prisma.blogPost.findFirst({ where: { slug, published: true } });
    if (!row) return [];
    const same = await this.prisma.blogPost.findMany({
      where: { published: true, category: row.category, slug: { not: slug } },
      take: 4,
      include: { author: PUBLIC_AUTHOR },
    });
    if (same.length) return same;
    return this.prisma.blogPost.findMany({
      where: { published: true, slug: { not: slug } },
      take: 4,
      include: { author: PUBLIC_AUTHOR },
    });
  }

  @Roles("manager")
  @Get("me/blogs")
  mine(@Req() req: Staff, @Query("community") community?: string) {
    return this.prisma.blogPost.findMany({
      where: { author_id: authorFor(req, community) },
      orderBy: { created_at: "desc" },
    });
  }

  @Roles("manager")
  @Post("blogs/ai-generate")
  aiGenerate(@Body() body: { title?: string; category?: string; rawText?: string }) {
    const title = body.title?.trim() || "International Scholarship Guide";
    const category = body.category?.trim() || "guide";
    const rawText = body.rawText?.trim();
    return this.contentService.generateGuide(title, category, rawText);
  }

  @Roles("manager")
  @Post("blogs")
  async create(@Req() req: Staff, @Body() body: Record<string, unknown>) {
    const title = String(body.title ?? "");
    const author_id = authorFor(req, body.community_id);
    const row = await this.prisma.blogPost.create({
      data: {
        title,
        slug: `${slugify(title)}-${Date.now()}`,
        content: String(body.content ?? ""),
        excerpt: (body.excerpt as string) ?? null,
        cover_image_url: (body.cover_image_url as string) ?? null,
        category: (body.category as string) ?? "guide",
        videos: await readVideos(body.videos, MAX_GUIDE_VIDEOS),
        author_id,
        // Chosen in the editor, or worked out from the title when left empty.
        funds: pickFunds(body.funds) ?? fundsOfGuide({ title, excerpt: (body.excerpt as string) ?? null }),
        published: Boolean(body.published),
      },
    });
    await this.history.add(req, { owner_id: author_id, action: "created", entity: "guide", entity_id: row.id, title });
    return row;
  }

  @Roles("manager")
  @Patch("blogs/:id")
  async update(@Req() req: Staff, @Param("id") id: string, @Body() { community_id: _, ...body }: Record<string, unknown>) {
    const before = await this.editable(id, req);
    const row = await this.prisma.blogPost.update({
      where: { id },
      data: { ...withoutProtected(body), ...("funds" in body ? { funds: pickFunds(body.funds) ?? [] } : {}), ...("videos" in body ? { videos: await readVideos(body.videos, MAX_GUIDE_VIDEOS) } : {}) } as never,
    });
    const changes = changedFields(before, row, Object.keys(body));
    if (changes) await this.history.add(req, { owner_id: row.author_id, action: "edited", entity: "guide", entity_id: id, title: row.title, changes });
    return row;
  }

  @Roles("manager")
  @Delete("blogs/:id")
  async remove(@Req() req: Staff, @Param("id") id: string) {
    await this.editable(id, req);
    const row = await this.prisma.blogPost.delete({ where: { id } });
    await this.history.add(req, { owner_id: row.author_id, action: "deleted", entity: "guide", entity_id: id, title: row.title });
    return row;
  }

  private async editable(id: string, req: Staff) {
    const row = await this.prisma.blogPost.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    if (!isAdmin(req.roles) && !ownsPost(req, row.author_id)) throw new ForbiddenException();
    return row;
  }
}
