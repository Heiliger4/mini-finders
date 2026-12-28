import { Controller, Get, Post, Patch, Delete, Body, Param, Req } from "@nestjs/common";
import { TrackersService, visibleTrackers } from "./trackers.service";
import { Roles } from "../common/decorators";
import { isAdmin } from "../common/roles";
import { Request } from "express";

@Controller("trackers")
export class TrackersController {
  constructor(private readonly trackersService: TrackersService) {}

  @Get("definitions")
  async getDefinitions(@Req() req: { roles?: string[] }) {
    return visibleTrackers(await this.trackersService.getDefinitions(), isAdmin(req.roles));
  }

  @Post("admin/definitions")
  @Roles("admin")
  async createDefinition(@Body() body: any) {
    return this.trackersService.createDefinition(body);
  }

  @Patch("admin/definitions/:slug")
  @Roles("admin")
  async updateDefinition(@Param("slug") slug: string, @Body() body: any) {
    return this.trackersService.updateDefinition(slug, body);
  }

  @Get("admin/definitions/:slug/steps")
  @Roles("admin")
  async stepUse(@Param("slug") slug: string) {
    return this.trackersService.stepUse(slug);
  }

  @Post("admin/definitions/:slug/steps/:id/remove")
  @Roles("admin")
  async removeStep(@Param("slug") slug: string, @Param("id") id: string, @Body("to") to?: string) {
    return this.trackersService.removeStep(slug, id, to);
  }

  @Post("admin/sections")
  @Roles("admin")
  async createSection(@Body() body: any) {
    return this.trackersService.createSection(body);
  }

  @Patch("admin/sections/reorder")
  @Roles("admin")
  async reorderSections(@Body("items") items: Array<{ id: string; order: number }>) {
    return this.trackersService.reorderSections(items);
  }

  @Patch("admin/sections/:id")
  @Roles("admin")
  async updateSection(@Param("id") id: string, @Body() body: any) {
    return this.trackersService.updateSection(id, body);
  }

  @Delete("admin/sections/:id")
  @Roles("admin")
  async deleteSection(@Param("id") id: string) {
    return this.trackersService.deleteSection(id);
  }

  @Delete("admin/definitions/:slug")
  @Roles("admin")
  async deleteDefinition(@Param("slug") slug: string) {
    return this.trackersService.deleteDefinition(slug);
  }

  @Get("user/:slug")
  async getUserEntries(@Param("slug") slug: string, @Req() req: any) {
    const userId = req.authUser?.id;
    return this.trackersService.getUserEntries(slug, userId);
  }

  @Post("user/:slug")
  async createUserEntry(@Param("slug") slug: string, @Req() req: any, @Body() body: any) {
    const userId = req.authUser?.id;
    return this.trackersService.createUserEntry(slug, userId, body);
  }

  @Post("admin/definitions/:slug/repair-steps")
  @Roles("admin")
  async repairSteps(@Param("slug") slug: string) {
    return this.trackersService.repairSteps(slug);
  }

  @Post("user/:slug/move")
  async moveUserEntries(@Param("slug") slug: string, @Req() req: any, @Body() body: any) {
    return this.trackersService.moveUserEntries(slug, req.authUser?.id, body?.ids, body?.stage_id);
  }

  @Patch("user/entry/:id")
  async updateUserEntry(@Param("id") id: string, @Req() req: any, @Body() body: any) {
    const userId = req.authUser?.id;
    return this.trackersService.updateUserEntry(id, userId, body);
  }

  @Delete("user/entry/:id")
  async deleteUserEntry(@Param("id") id: string, @Req() req: any) {
    const userId = req.authUser?.id;
    return this.trackersService.deleteUserEntry(id, userId);
  }

  @Post("link-preview")
  async getLinkPreview(@Body("url") url: string) {
    return this.trackersService.getLinkPreview(url);
  }
}
