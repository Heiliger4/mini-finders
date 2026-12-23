import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { FeaturesService, type PlanConfigDetails } from "../billing/features.service";
import { Roles } from "../common/decorators";

@Controller("admin/plans")
@Roles("admin")
export class AdminPlansController {
  constructor(private readonly features: FeaturesService) {}

  // What a paid feature does when a plan lacks it: a preview with an upgrade, or nothing at all.
  @Get("modes")
  modes() {
    return this.features.modes();
  }

  @Patch("modes")
  saveModes(@Body() body: Record<string, string>) {
    return this.features.saveModes(body ?? {});
  }

  @Get()
  list() {
    return this.features.listPlans();
  }

  @Post()
  async create(@Body() body: Partial<PlanConfigDetails> & { id: string }) {
    const slug = body.id?.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!slug) throw new BadRequestException("Plan ID/slug is required");
    const { id: _ignored, ...data } = body;
    return this.features.savePlan(slug, data);
  }

  @Patch(":id")
  save(@Param("id") id: string, @Body() body: Partial<PlanConfigDetails> & { id?: string }) {
    const slug = id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!slug) throw new BadRequestException("Invalid plan ID");
    const { id: _ignored, ...data } = body;
    return this.features.savePlan(slug, data);
  }

  @Delete(":id")
  delete(@Param("id") id: string) {
    return this.features.deletePlan(id);
  }
}
