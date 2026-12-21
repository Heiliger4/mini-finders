import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { Public, Roles } from "../common/decorators";

@Controller()
export class AdsController {
  constructor(private readonly prisma: PrismaClient) {}

  @Public()
  @Get("ads")
  list(@Query("placement") placement?: string) {
    return this.prisma.adBanner.findMany({
      where: { active: true, ...(placement ? { placement } : {}) },
      orderBy: { created_at: "desc" },
    });
  }

  @Roles("admin")
  @Get("admin/ads")
  all() {
    return this.prisma.adBanner.findMany({ orderBy: { created_at: "desc" } });
  }

  @Roles("admin")
  @Post("admin/ads")
  create(@Body() body: Record<string, unknown>) {
    return this.prisma.adBanner.create({
      data: {
        title: String(body.title ?? "Untitled"),
        placement: String(body.placement ?? "home-hero"),
        description: body.description ? String(body.description) : null,
        image_url: body.image_url ? String(body.image_url) : null,
        link_url: body.link_url ? String(body.link_url) : null,
        phone: body.phone ? String(body.phone) : null,
        email: body.email ? String(body.email) : null,
        active: body.active !== false,
      },
    });
  }

  @Roles("admin")
  @Patch("admin/ads/:id")
  update(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = String(body.title);
    if (body.placement !== undefined) data.placement = String(body.placement);
    if (body.description !== undefined) data.description = body.description ? String(body.description) : null;
    if (body.image_url !== undefined) data.image_url = body.image_url ? String(body.image_url) : null;
    if (body.link_url !== undefined) data.link_url = body.link_url ? String(body.link_url) : null;
    if (body.phone !== undefined) data.phone = body.phone ? String(body.phone) : null;
    if (body.email !== undefined) data.email = body.email ? String(body.email) : null;
    if (body.active !== undefined) data.active = Boolean(body.active);
    return this.prisma.adBanner.update({ where: { id }, data: data as never });
  }

  @Roles("admin")
  @Delete("admin/ads/:id")
  remove(@Param("id") id: string) {
    return this.prisma.adBanner.delete({ where: { id } });
  }

  @Public()
  @Post("ads/:id/events")
  event(
    @Param("id") id: string,
    @Body() body: { eventType: string; sessionId?: string; pagePath?: string },
    @Req() req: { authUser?: { id: string } },
  ) {
    return this.prisma.adEvent.create({
      data: {
        ad_id: id,
        event_type: body.eventType === "click" ? "click" : "impression",
        session_id: body.sessionId,
        page_path: body.pagePath,
        user_id: req.authUser?.id,
      },
    });
  }

  @Roles("admin")
  @Get("admin/ads/analytics")
  async analytics() {
    const ads = await this.prisma.adBanner.findMany({ include: { events: { select: { event_type: true } } }, orderBy: { created_at: "desc" } });
    return ads.map(({ events, ...ad }) => {
      const impressions = events.filter((e) => e.event_type === "impression").length;
      const clicks = events.filter((e) => e.event_type === "click").length;
      return {
        ...ad,
        impressions,
        clicks,
        ctr: impressions ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
      };
    });
  }
}
