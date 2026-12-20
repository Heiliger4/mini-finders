import { BadRequestException, Body, Controller, Delete, Get, Put, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { readAnswers } from "@finders/shared";
import { Limit } from "../common/limits";

type Req = { authUser: { id: string } };

// A signed-in student's own answers to the career test. Only the answers are stored: the result
// is worked out from them, so better norms also improve old results.
@Controller("assessment")
export class AssessmentController {
  constructor(private readonly prisma: PrismaClient) {}

  @Get()
  async mine(@Req() req: Req) {
    const row = await this.prisma.assessment.findUnique({ where: { user_id: req.authUser.id } });
    return { answers: row ? readAnswers(row.answers) : null, taken_at: row?.updated_at ?? null };
  }

  @Limit(20)
  @Put()
  async save(@Body() body: unknown, @Req() req: Req) {
    const answers = readAnswers(body);
    if (!answers) throw new BadRequestException("Some questions have no answer yet.");
    const user_id = req.authUser.id;
    await this.prisma.assessment.upsert({ where: { user_id }, create: { user_id, answers }, update: { answers } });
    return { ok: true };
  }

  @Delete()
  async remove(@Req() req: Req) {
    await this.prisma.assessment.deleteMany({ where: { user_id: req.authUser.id } });
    return { ok: true };
  }
}
