import { LIST_OMIT } from "../common/public-shapes";
import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Post, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { FeaturesService } from "../billing/features.service";
import { scholarshipCover } from "../common/covers";
import { slugify } from "../common/util";

@Controller("saved")
export class SavedController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly features: FeaturesService,
  ) {}

  @Get()
  async list(@Req() req: { authUser: { id: string } }) {
    const rows = await this.prisma.savedScholarship.findMany({
      where: { user_id: req.authUser.id },
      orderBy: { created_at: "desc" },
      include: { scholarship: { omit: LIST_OMIT } },
    });
    return rows.map((row) => ({
      ...row,
      scholarship: {
        ...row.scholarship,
        image_url: scholarshipCover(row.scholarship.id, row.scholarship.image_url),
      },
    }));
  }

  @Post()
  async create(
    @Req() req: { authUser: { id: string }; roles: string[] },
    @Body() body: Record<string, unknown>,
  ) {
    const rawId = String(body?.scholarshipId ?? body?.scholarship_id ?? "").trim();
    if (!rawId) {
      throw new BadRequestException("scholarship_id is required");
    }

    const scholarship = await this.resolveScholarship(rawId);
    if (!scholarship) {
      throw new NotFoundException(`Scholarship '${rawId}' not found`);
    }

    const targetId = scholarship.id;
    const existing = await this.prisma.savedScholarship.findUnique({
      where: {
        user_id_scholarship_id: {
          user_id: req.authUser.id,
          scholarship_id: targetId,
        },
      },
    });

    if (!existing) await this.features.assertSaveRoom(req.authUser.id, req.roles ?? []);

    return this.prisma.savedScholarship.upsert({
      where: {
        user_id_scholarship_id: {
          user_id: req.authUser.id,
          scholarship_id: targetId,
        },
      },
      create: { user_id: req.authUser.id, scholarship_id: targetId },
      update: {},
    });
  }

  @Delete(":scholarshipId")
  async remove(@Req() req: { authUser: { id: string } }, @Param("scholarshipId") rawId: string) {
    const scholarship = await this.resolveScholarship(rawId);
    const targetId = scholarship ? scholarship.id : rawId;

    try {
      return await this.prisma.savedScholarship.delete({
        where: {
          user_id_scholarship_id: {
            user_id: req.authUser.id,
            scholarship_id: targetId,
          },
        },
      });
    } catch {
      throw new NotFoundException(`Saved scholarship record not found`);
    }
  }

  private async resolveScholarship(rawId: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId);
    let scholarship = null;

    if (isUuid) {
      try {
        scholarship = await this.prisma.scholarship.findUnique({
          where: { id: rawId },
        });
      } catch {
        scholarship = null;
      }
    }

    if (!scholarship) {
      try {
        scholarship = await this.prisma.scholarship.findFirst({
          where: {
            title: { equals: rawId, mode: "insensitive" },
          },
        });
      } catch {
        scholarship = null;
      }
    }

    if (!scholarship) {
      try {
        const all = await this.prisma.scholarship.findMany({ select: { id: true, title: true } });
        const match = all.find(
          (s) => s.id === rawId || slugify(s.title) === rawId.toLowerCase()
        );
        if (match?.id) {
          scholarship = await this.prisma.scholarship.findUnique({ where: { id: match.id } });
        }
      } catch {
        scholarship = null;
      }
    }

    return scholarship;
  }
}
