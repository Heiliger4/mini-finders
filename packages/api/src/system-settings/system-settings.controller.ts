import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { Public, Roles } from "../common/decorators";
import { SystemSettingsService } from "./system-settings.service";

@Controller()
export class SystemSettingsController {
  constructor(private readonly service: SystemSettingsService) {}

  @Public()
  @Get("system-settings/ai-knowledge")
  async getAiKnowledge() {
    return this.service.getAiKnowledge();
  }

  @Roles("admin")
  @Patch("admin/system-settings/ai-knowledge")
  async updateAiKnowledge(@Body() body: { customInstructions?: string; documents?: any[] }) {
    return this.service.updateAiKnowledge(body);
  }

  @Public()
  @Get("system-settings")
  async getAll() {
    return this.service.getAll();
  }

  @Public()
  @Get("system-settings/:key")
  async getByKey(@Param("key") key: string) {
    return this.service.getByKey(key);
  }

  @Roles("admin")
  @Patch("admin/system-settings/:key")
  async updateKey(@Param("key") key: string, @Body() body: { items: string[] }) {
    return this.service.updateKey(key, body.items ?? []);
  }

  @Roles("admin")
  @Post("admin/system-settings/:key/reset")
  async resetKey(@Param("key") key: string) {
    return this.service.resetKey(key);
  }
}
