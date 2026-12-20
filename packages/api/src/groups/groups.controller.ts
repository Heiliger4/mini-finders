import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Req, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { readAnswers, scoreTest, summarise, TEAM_MINIMUM } from "@finders/shared";
import { PrismaClient } from "@prisma/client";
import { makeCode } from "../common/code";
import { Public, Roles } from "../common/decorators";
import { Limit } from "../common/limits";
import { imageUpload } from "../common/upload";
import { StorageService } from "../storage/storage.service";

type Req = { authUser: { id: string } };
const KINDS = ["school", "company", "brand"];
const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

function readOrg(body: Record<string, unknown>) {
  const name = text(body.name, 120);
  const about = text(body.about, 1000);
  if (!name || !about) throw new BadRequestException("Enter the name, and who will take the test.");
  const website = text(body.website, 300);
  if (website && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(website)) throw new BadRequestException("Enter the full website address, starting with https://");
  return { name, about, website, city: text(body.city, 80) };
}

// Schools, companies and anyone with their own name on the career test.
@Controller()
export class GroupsController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly storage: StorageService,
  ) {}

  // ---- people who take the test, with a code and no account ----

  @Public()
  @Limit(60)
  @Get("test-groups/:code")
  async open(@Param("code") code: string) {
    const g = await this.byCode(code);
    return { name: g.name, org: { name: g.org.name, kind: g.org.kind, logo_url: g.org.logo_url, color: g.org.color, website: g.org.website } };
  }

  // A whole class shares one school network, so this allows more than one person a second.
  @Public()
  @Limit(90)
  @Post("test-groups/:code/results")
  async submit(@Param("code") code: string, @Body() body: Record<string, unknown>) {
    const g = await this.byCode(code);
    const answers = readAnswers(body.answers);
    if (!answers) throw new BadRequestException("Some questions have no answer yet.");
    if (body.agreed !== true) throw new BadRequestException("Please agree first, so we can share your answers.");
    const company = g.org.kind === "company";
    const name = text(body.name, 80);
    if (!company && !name) throw new BadRequestException("Enter your name.");
    if ((await this.prisma.groupResult.count({ where: { group_id: g.id } })) >= 500) throw new BadRequestException("This group is full. Ask for a new code.");
    await this.prisma.groupResult.create({ data: { group_id: g.id, name: company ? null : name, answers } });
    return { ok: true };
  }

  // ---- the owner ----

  @Get("test-orgs")
  mine(@Req() req: Req) {
    return this.prisma.testOrg.findMany({ where: { owner_id: req.authUser.id }, orderBy: { created_at: "asc" }, include: { groups: { orderBy: { created_at: "desc" }, include: { _count: { select: { results: true } } } } } });
  }

  @Limit(5)
  @Post("test-orgs")
  async ask(@Body() body: Record<string, unknown>, @Req() req: Req) {
    const kind = KINDS.find((k) => k === body.kind);
    if (!kind) throw new BadRequestException("Choose school, company or your own name.");
    const owner_id = req.authUser.id;
    if ((await this.prisma.testOrg.count({ where: { owner_id } })) >= 5) throw new BadRequestException("You already have five. Write to us if you need more.");
    return this.prisma.testOrg.create({ data: { owner_id, kind, ...readOrg(body) } });
  }

  @Patch("test-orgs/:id")
  async edit(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: Req) {
    await this.own(id, req);
    const logo_url = text(body.logo_url, 1000);
    if (logo_url && !/^(https:\/\/|\/)/.test(logo_url)) throw new BadRequestException("Upload the logo again.");
    const color = text(body.color, 7);
    return this.prisma.testOrg.update({ where: { id }, data: { ...readOrg(body), logo_url, color: color && /^#[0-9a-f]{6}$/i.test(color) ? color : null } });
  }

  @Limit(10)
  @Post("test-orgs/:id/logo")
  @UseInterceptors(FileInterceptor("file", imageUpload))
  async logo(@Param("id") id: string, @UploadedFile() file: Express.Multer.File, @Req() req: Req) {
    await this.own(id, req);
    return this.storage.uploadImage(file, "logo");
  }

  @Limit(20)
  @Post("test-orgs/:id/groups")
  async addGroup(@Param("id") org_id: string, @Body() body: Record<string, unknown>, @Req() req: Req) {
    const org = await this.own(org_id, req);
    if (org.status !== "approved") throw new BadRequestException("We are still reading your request. You can make groups once it is approved.");
    const name = text(body.name, 80);
    if (!name) throw new BadRequestException("Enter a name, such as Grade 11 A.");
    if ((await this.prisma.testGroup.count({ where: { org_id } })) >= 100) throw new BadRequestException("You have 100 groups. Delete one you no longer need.");
    return this.prisma.testGroup.create({ data: { org_id, name, code: makeCode(6) } });
  }

  @Get("test-orgs/groups/:id")
  async group(@Param("id") id: string, @Req() req: Req) {
    const g = await this.ownGroup(id, req);
    const rows = await this.prisma.groupResult.findMany({ where: { group_id: id }, orderBy: { created_at: "desc" } });
    const answers = rows.flatMap((r) => readAnswers(r.answers) ?? []);
    const company = g.org.kind === "company";
    return {
      id,
      name: g.name,
      code: g.code,
      open: g.open,
      kind: g.org.kind,
      count: rows.length,
      // Below this many, averages could give one person away.
      summary: company && rows.length < TEAM_MINIMUM ? null : summarise(answers),
      people: company
        ? []
        : rows.flatMap((r) => {
            const a = readAnswers(r.answers);
            if (!a) return [];
            const t = scoreTest(a);
            return [{ id: r.id, name: r.name, at: r.created_at, code: t.code, fields: t.fields.slice(0, 3).map((f) => f.label), stream: t.stream, flat: t.flat, answers: a }];
          }),
    };
  }

  @Patch("test-orgs/groups/:id")
  async setOpen(@Param("id") id: string, @Body() body: { open?: boolean }, @Req() req: Req) {
    await this.ownGroup(id, req);
    await this.prisma.testGroup.update({ where: { id }, data: { open: body.open === true } });
    return { ok: true };
  }

  @Delete("test-orgs/groups/:id")
  async removeGroup(@Param("id") id: string, @Req() req: Req) {
    await this.ownGroup(id, req);
    await this.prisma.testGroup.delete({ where: { id } });
    return { ok: true };
  }

  @Delete("test-orgs/groups/:id/results/:resultId")
  async removeResult(@Param("id") id: string, @Param("resultId") resultId: string, @Req() req: Req) {
    const g = await this.ownGroup(id, req);
    if (g.org.kind === "company") throw new NotFoundException();
    await this.prisma.groupResult.deleteMany({ where: { id: resultId, group_id: id } });
    return { ok: true };
  }

  // ---- admins ----

  @Roles("admin")
  @Get("admin/test-orgs")
  all() {
    return this.prisma.testOrg.findMany({ orderBy: { created_at: "desc" }, take: 500, include: { owner: { select: { name: true, email: true } }, _count: { select: { groups: true } } } });
  }

  @Roles("admin")
  @Post("admin/test-orgs/:id/:decision")
  async decide(@Param("id") id: string, @Param("decision") decision: string) {
    const status = { approve: "approved", decline: "declined" }[decision];
    if (!status) throw new NotFoundException();
    await this.prisma.testOrg.update({ where: { id }, data: { status } });
    return { ok: true };
  }

  private async byCode(code: string) {
    const g = await this.prisma.testGroup.findUnique({ where: { code: code.toUpperCase().slice(0, 12) }, include: { org: true } });
    if (!g || !g.open || g.org.status !== "approved") throw new NotFoundException("This code does not work, or the group is closed. Ask the person who gave it to you.");
    return g;
  }
  private async own(id: string, req: Req) {
    const org = await this.prisma.testOrg.findFirst({ where: { id, owner_id: req.authUser.id } });
    if (!org) throw new NotFoundException();
    return org;
  }
  private async ownGroup(id: string, req: Req) {
    const g = await this.prisma.testGroup.findFirst({ where: { id, org: { owner_id: req.authUser.id } }, include: { org: true } });
    if (!g) throw new NotFoundException();
    return g;
  }
}
