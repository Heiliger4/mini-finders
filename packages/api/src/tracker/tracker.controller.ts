import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { FeaturesService } from "../billing/features.service";
import { isAdmin } from "../common/roles";

@Controller("tracker")
export class TrackerController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly features: FeaturesService,
  ) {}

  @Get()
  list(@Req() req: { authUser: { id: string } }) {
    return this.prisma.applicationTracker.findMany({
      where: { user_id: req.authUser.id },
      orderBy: { created_at: "desc" },
      include: { professor: true },
    });
  }

  @Post()
  async create(
    @Req() req: { authUser: { id: string }; roles: string[] },
    @Body() body: Record<string, unknown>,
  ) {
    const userId = req.authUser.id;
    const scholarshipId = body.scholarship_id ? String(body.scholarship_id) : null;
    const scholarshipTitle = String(body.scholarship_title ?? "").trim();

    // Check if entry is already being tracked by this user
    let existing = null;
    if (scholarshipId) {
      existing = await this.prisma.applicationTracker.findFirst({
        where: { user_id: userId, scholarship_id: scholarshipId },
      });
    }
    if (!existing && scholarshipTitle) {
      existing = await this.prisma.applicationTracker.findFirst({
        where: {
          user_id: userId,
          scholarship_title: { equals: scholarshipTitle, mode: "insensitive" },
        },
      });
    }

    if (existing) {
      return existing;
    }

    await this.features.assertTrackerRoom(userId, req.roles ?? []);
    return this.prisma.applicationTracker.create({
      data: {
        user_id: userId,
        scholarship_title: scholarshipTitle,
        scholarship_id: scholarshipId,
        status: (body.status as string) ?? "interested",
        notes: (body.notes as string) ?? null,
        deadline: body.deadline ? new Date(String(body.deadline)) : null,
        applied_date: body.applied_date ? new Date(String(body.applied_date)) : null,
        essay_status: (body.essay_status as string) ?? "not_started",
        documents_status: (body.documents_status as string) ?? "not_started",
        recommendation_letters: (body.recommendation_letters as string) ?? "not_started",
        application_link: (body.application_link as string) ?? null,
        portal_link: (body.portal_link as string) ?? null,
        priority: (body.priority as string) ?? "medium",
        amount: (body.amount as string) ?? null,
        professor_id: body.professor_id ? String(body.professor_id) : null,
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
      "scholarship_title",
      "status",
      "notes",
      "deadline",
      "applied_date",
      "essay_status",
      "documents_status",
      "recommendation_letters",
      "application_link",
      "portal_link",
      "interview_date",
      "result_date",
      "priority",
      "amount",
      "professor_id",
    ] as const;
    const data: Record<string, unknown> = {};
    for (const key of allowed) {
      if (!(key in body)) continue;
      const value = body[key];
      if (value === "" || value === null) {
        data[key] = null;
      } else if (key.endsWith("_date") || key === "deadline") {
        data[key] = new Date(String(value));
      } else {
        data[key] = value;
      }
    }
    return this.prisma.applicationTracker.update({ where: { id }, data: data as never });
  }

  @Delete(":id")
  async remove(@Req() req: { authUser: { id: string }; roles?: string[] }, @Param("id") id: string) {
    await this.assertOwner(id, req.authUser.id, req.roles ?? []);
    return this.prisma.applicationTracker.delete({ where: { id } });
  }

  private async assertOwner(id: string, userId: string, roles: string[] = []) {
    const row = await this.prisma.applicationTracker.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Tracker entry not found");
    if (row.user_id !== userId && !isAdmin(roles)) throw new ForbiddenException("You cannot modify this application entry");
  }
}
