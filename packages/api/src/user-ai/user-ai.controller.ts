import { Body, Controller, Get, Patch, Req, UnauthorizedException } from "@nestjs/common";
import { UserAiService, UserAiDocCard } from "./user-ai.service";

@Controller("user/ai-settings")
export class UserAiController {
  constructor(private readonly service: UserAiService) {}

  @Get()
  async getMyAiSetting(@Req() req: { authUser?: { id: string } }) {
    if (!req.authUser?.id) throw new UnauthorizedException("Sign in required");
    return this.service.getUserAiSetting(req.authUser.id);
  }

  @Patch()
  async updateMyAiSetting(
    @Req() req: { authUser?: { id: string } },
    @Body()
    body: {
      customInstructions?: string;
      rules?: string[];
      documents?: UserAiDocCard[];
      openRouterKey?: string | null;
      openRouterModel?: string | null;
    },
  ) {
    if (!req.authUser?.id) throw new UnauthorizedException("Sign in required");
    return this.service.updateUserAiSetting(req.authUser.id, body);
  }
}
