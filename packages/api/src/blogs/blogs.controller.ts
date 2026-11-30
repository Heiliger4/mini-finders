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
import { PrismaClient } from "@prisma/client";
import { Public, Roles } from "../common/decorators";
import { parsePage, slugify } from "../common/util";
import { ContentService } from "../content/content.service";

@Controller()
export class BlogsController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly contentService: ContentService,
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
  ) {
    const p = parsePage(page, limit, 9);
    const where = {
      published: true,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" as const } },
              { excerpt: { contains: q, mode: "insensitive" as const } },
              { content: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
      ...(category ? { category } : {}),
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
        omit: { content: true },
        include: { author: PUBLIC_AUTHOR },
      }),
      this.prisma.blogPost.count({ where }),
    ]);
    return { items, count, page: p.page, limit: p.limit };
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
  mine(@Req() req: { authUser: { id: string } }) {
    return this.prisma.blogPost.findMany({
      where: { author_id: req.authUser.id },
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
  create(@Req() req: { authUser: { id: string } }, @Body() body: Record<string, unknown>) {
    const title = String(body.title ?? "");
    return this.prisma.blogPost.create({
      data: {
        title,
        slug: `${slugify(title)}-${Date.now()}`,
        content: String(body.content ?? ""),
        excerpt: (body.excerpt as string) ?? null,
        cover_image_url: (body.cover_image_url as string) ?? null,
        category: (body.category as string) ?? "guide",
        youtube_url: (body.youtube_url as string) ?? null,
        author_id: req.authUser.id,
        published: Boolean(body.published),
      },
    });
  }

  @Roles("manager")
  @Patch("blogs/:id")
  async update(
    @Req() req: { authUser: { id: string }; roles?: string[] },
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
  ) {
    await this.assertAuthor(id, req.authUser.id, req.roles);
    return this.prisma.blogPost.update({ where: { id }, data: withoutProtected(body) as never });
  }

  @Roles("manager")
  @Delete("blogs/:id")
  async remove(@Req() req: { authUser: { id: string }; roles?: string[] }, @Param("id") id: string) {
    await this.assertAuthor(id, req.authUser.id, req.roles);
    return this.prisma.blogPost.delete({ where: { id } });
  }

  private async assertAuthor(id: string, userId: string, roles: string[] = []) {
    const row = await this.prisma.blogPost.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    if (!isAdmin(roles) && row.author_id !== userId) throw new ForbiddenException();
  }
}
