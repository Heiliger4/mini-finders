import { Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Patch, Post, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { FeaturesService } from "../billing/features.service";
import { isAdmin } from "../common/roles";

@Controller("professors")
export class ProfessorsController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly features: FeaturesService,
  ) {}

  @Get()
  list(@Req() req: { authUser: { id: string } }) {
    return this.prisma.professorContact.findMany({
      where: { user_id: req.authUser.id },
      orderBy: { updated_at: "desc" },
    });
  }

  @Post()
  async create(@Req() req: { authUser: { id: string }; roles: string[] }, @Body() body: Record<string, unknown>) {
    await this.features.assertProfessorRoom(req.authUser.id, req.roles ?? []);
    return this.prisma.professorContact.create({
      data: {
        user_id: req.authUser.id,
        name: String(body.name ?? "").trim() || "Untitled",
        title: str(body.title),
        university: str(body.university),
        department: str(body.department),
        lab_name: str(body.lab_name),
        lab_link: str(body.lab_link),
        email: str(body.email),
        phone: str(body.phone),
        country: str(body.country),
        research_area: str(body.research_area),
        notes: str(body.notes),
        status: String(body.status ?? "to_contact"),
      },
    });
  }

  @Patch(":id")
  async update(
    @Req() req: { authUser: { id: string }; roles?: string[] },
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
  ) {
    await this.assertOwner(id, req.authUser.id, req.roles ?? []);
    const allowed = [
      "name",
      "title",
      "university",
      "department",
      "lab_name",
      "lab_link",
      "email",
      "phone",
      "country",
      "research_area",
      "notes",
      "status",
    ] as const;
    const data: Record<string, unknown> = {};
    for (const key of allowed) {
      if (key in body) data[key] = body[key] === "" ? null : body[key];
    }
    return this.prisma.professorContact.update({ where: { id }, data });
  }

  @Delete(":id")
  async remove(@Req() req: { authUser: { id: string }; roles?: string[] }, @Param("id") id: string) {
    await this.assertOwner(id, req.authUser.id, req.roles ?? []);
    return this.prisma.professorContact.delete({ where: { id } });
  }

  private async assertOwner(id: string, userId: string, roles: string[] = []) {
    const row = await this.prisma.professorContact.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Professor contact not found");
    if (row.user_id !== userId && !isAdmin(roles)) throw new ForbiddenException("You cannot modify this professor entry");
  }
}

function str(value: unknown) {
  if (value == null || value === "") return null;
  return String(value);
}
