import { BadRequestException, Body, Controller, NotFoundException, Post } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { Roles } from "../common/decorators";

type Guide = { slug?: unknown; title?: unknown; category?: unknown; excerpt?: unknown; cover?: unknown; content?: unknown };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Publishes a community's prepared guides (a file shipped with the site, e.g. /hub-guides/ethio-china.json)
// one at a time, as that community. It only creates or updates guides by slug, or sets a cover:
// it never deletes anything.
@Controller("admin/hub-guides")
@Roles("admin")
export class HubGuidesController {
  constructor(private readonly prisma: PrismaClient) {}

  private async hub(email: unknown) {
    const address = text(email, 200).toLowerCase();
    const user = address ? await this.prisma.user.findUnique({ where: { email: address }, select: { id: true } }) : null;
    if (!user) throw new NotFoundException("That community account is not on the site.");
    return user.id;
  }

  /** Which of these guides the community has published already. */
  @Post("status")
  async status(@Body() body: { manager_email?: unknown; slugs?: unknown }) {
    const author = await this.hub(body?.manager_email);
    const slugs = Array.isArray(body?.slugs) ? body.slugs.filter((s): s is string => typeof s === "string" && SLUG.test(s)).slice(0, 200) : [];
    const rows = await this.prisma.blogPost.findMany({ where: { slug: { in: slugs } }, select: { slug: true, author_id: true, updated_at: true } });
    return { guides: rows.map((r) => ({ slug: r.slug, ours: r.author_id === author, updated_at: r.updated_at })) };
  }

  /** "full" creates the guide or replaces it; "cover" only changes the cover of a guide the community already has. */
  @Post()
  async publish(@Body() body: { manager_email?: unknown; mode?: unknown; guide?: Guide }) {
    const author = await this.hub(body?.manager_email);
    const g = body?.guide ?? {};
    const slug = text(g.slug, 120);
    if (!SLUG.test(slug)) throw new BadRequestException("A guide needs a slug of lowercase letters, numbers and dashes.");
    const cover = text(g.cover, 1000);
    if (cover && !/^https:\/\//.test(cover)) throw new BadRequestException("The cover must be an https address.");
    const existing = await this.prisma.blogPost.findUnique({ where: { slug }, select: { author_id: true } });
    if (existing && existing.author_id !== author) throw new BadRequestException(`Another account already has a guide at /guides/${slug}.`);

    if (body?.mode === "cover") {
      if (!existing) return { slug, result: "missing" as const };
      if (cover) await this.prisma.blogPost.update({ where: { slug }, data: { cover_image_url: cover } });
      return { slug, result: "cover" as const };
    }

    const title = text(g.title, 255);
    const content = typeof g.content === "string" ? g.content : "";
    if (!title || !content.trim()) throw new BadRequestException("A guide needs a title and content.");
    if (content.length > 400_000) throw new BadRequestException("This guide is too long.");
    const post = { title, content, excerpt: text(g.excerpt, 500) || null, cover_image_url: cover || null, category: text(g.category, 40) || "guide", published: true, author_id: author };
    await this.prisma.blogPost.upsert({ where: { slug }, create: { ...post, slug }, update: post });
    return { slug, result: existing ? ("updated" as const) : ("created" as const) };
  }
}
