import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Post, Req, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { PrismaClient } from "@prisma/client";
import { FUND_SLUGS, KNOWLEDGE_ALL } from "@finders/shared";
import { Roles } from "../common/decorators";
import { documentUpload, readDocument, readLink } from "../common/read-document";

const MAX = 60_000;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// What admins give Quill to read about a fund: files, web pages, guides from this site, or
// pasted text. Only the words are kept, never the file.
@Roles("admin")
@Controller("admin/knowledge")
export class KnowledgeController {
  constructor(private readonly prisma: PrismaClient) {}

  @Get()
  async list() {
    const rows = await this.prisma.fundKnowledge.findMany({ orderBy: { created_at: "desc" }, include: { guide: { select: { title: true, slug: true, published: true } } } });
    return rows.map(({ content, guide, ...r }) => ({ ...r, title: guide?.title ?? r.title, url: guide ? `/guides/${guide.slug}` : r.url, hidden: guide ? !guide.published : false, words: content.split(/\s+/).filter(Boolean).length, preview: content.slice(0, 280) }));
  }

  @Post()
  async add(@Body() body: Record<string, unknown>, @Req() req: { authUser: { id: string } }) {
    const base = { fund: this.fund(body.fund), added_by: req.authUser.id };
    if (body.kind === "guide") {
      const guide = await this.prisma.blogPost.findFirst({ where: { id: text(body.guide_id, 60), published: true }, select: { id: true, title: true } });
      if (!guide) throw new BadRequestException("Choose a guide.");
      if (await this.prisma.fundKnowledge.count({ where: { fund: base.fund, guide_id: guide.id } })) throw new BadRequestException("That guide is already attached.");
      // Read again each time, so an edited guide never goes stale here.
      return this.prisma.fundKnowledge.create({ data: { ...base, kind: "guide", guide_id: guide.id, title: guide.title.slice(0, 200), content: "" } });
    }
    if (body.kind === "link") {
      const url = text(body.url, 2000);
      if (!/^https?:\/\//i.test(url)) throw new BadRequestException("Enter the full link, starting with https://");
      const page = await readLink(url, MAX);
      return this.prisma.fundKnowledge.create({ data: { ...base, kind: "link", url, title: text(body.title, 200) || page.title || new URL(url).hostname, content: page.text } });
    }
    const content = text(body.content, MAX);
    const title = text(body.title, 200);
    if (!title || content.length < 40) throw new BadRequestException("Give it a title and at least a sentence or two.");
    return this.prisma.fundKnowledge.create({ data: { ...base, kind: "text", title, content } });
  }

  @Post("file")
  @UseInterceptors(FileInterceptor("file", documentUpload))
  async file(@UploadedFile() file: Express.Multer.File | undefined, @Body() body: { fund?: string; title?: string }, @Req() req: { authUser: { id: string } }) {
    if (!file) throw new BadRequestException("Choose a file.");
    const fund = this.fund(body.fund);
    const content = await readDocument(file.buffer, MAX);
    // Browsers send the name as Latin-1.
    const name = Buffer.from(file.originalname, "latin1").toString("utf8");
    return this.prisma.fundKnowledge.create({ data: { fund, kind: "file", title: (text(body.title, 200) || name).slice(0, 200), content, added_by: req.authUser.id } });
  }

  /** Read a web page again, after it changed. */
  @Post(":id/refresh")
  async refresh(@Param("id") id: string) {
    const row = await this.prisma.fundKnowledge.findFirst({ where: { id, kind: "link" } });
    if (!row?.url) throw new NotFoundException();
    const page = await readLink(row.url, MAX);
    await this.prisma.fundKnowledge.update({ where: { id }, data: { content: page.text } });
    return { ok: true };
  }

  @Delete(":id")
  async remove(@Param("id") id: string) {
    await this.prisma.fundKnowledge.deleteMany({ where: { id } });
    return { ok: true };
  }

  private fund(value: unknown) {
    if (value === KNOWLEDGE_ALL || FUND_SLUGS.includes(value as string)) return value as string;
    throw new BadRequestException("Choose a fund.");
  }
}
