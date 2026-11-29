import {
  Controller,
  Get,
  Post,
  Delete,
  Query,
  Req,
  Res,
  HttpCode,
  BadRequestException,
} from "@nestjs/common";
import { Response } from "express";
import { Public } from "../common/decorators";
import { LinkedInService } from "./linkedin.service";
import { publicAppUrl } from "./linkedin-config";

@Controller("linkedin")
export class LinkedInController {
  constructor(private readonly linkedinService: LinkedInService) {}

  @Public()
  @Get()
  async startOAuth(
    @Req() req: { authUser?: { id: string } },
    @Query("userId") queryUserId: string,
    @Res() res: Response,
  ) {
    const frontendUrl = publicAppUrl();
    try {
      const userId = req.authUser?.id || queryUserId;
      if (!userId) {
        return res.redirect(
          `${frontendUrl}/dashboard?tab=profile&linkedin_error=${encodeURIComponent(
            "Please sign in before connecting LinkedIn.",
          )}`,
        );
      }
      const { url } = this.linkedinService.generateOAuthUrl(userId);
      return res.redirect(url);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "LinkedIn OAuth failed";
      return res.redirect(
        `${frontendUrl}/dashboard?tab=profile&linkedin_error=${encodeURIComponent(msg)}`,
      );
    }
  }

  @Public()
  @Get("callback")
  async handleCallback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Query("error") error: string,
    @Query("error_description") errorDesc: string,
    @Res() res: Response,
  ) {
    const frontendUrl = publicAppUrl();

    if (error) {
      return res.redirect(
        `${frontendUrl}/dashboard?tab=profile&linkedin_error=${encodeURIComponent(
          errorDesc || error,
        )}`,
      );
    }

    if (!code || !state) {
      return res.redirect(
        `${frontendUrl}/dashboard?tab=profile&linkedin_error=${encodeURIComponent(
          "Missing authorization code or state parameter.",
        )}`,
      );
    }

    const userId = this.linkedinService.validateState(state);
    if (!userId) {
      return res.redirect(
        `${frontendUrl}/dashboard?tab=profile&linkedin_error=${encodeURIComponent(
          "Invalid or expired OAuth state parameter.",
        )}`,
      );
    }

    try {
      await this.linkedinService.exchangeCodeAndFetchProfile(code, userId);
      return res.redirect(`${frontendUrl}/dashboard?tab=profile&linkedin=success`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "LinkedIn OAuth failed";
      return res.redirect(
        `${frontendUrl}/dashboard?tab=profile&linkedin_error=${encodeURIComponent(msg)}`,
      );
    }
  }

  @Get("status")
  async getStatus(@Req() req: { authUser: { id: string } }) {
    if (!req.authUser?.id) {
      throw new BadRequestException("User must be authenticated.");
    }
    return this.linkedinService.getStatus(req.authUser.id);
  }

  @Post("import")
  async importProfile(@Req() req: { authUser: { id: string } }) {
    if (!req.authUser?.id) {
      throw new BadRequestException("User must be authenticated.");
    }
    return this.linkedinService.reimportProfile(req.authUser.id);
  }

  @Delete("disconnect")
  @HttpCode(200)
  async disconnect(@Req() req: { authUser: { id: string } }) {
    if (!req.authUser?.id) {
      throw new BadRequestException("User must be authenticated.");
    }
    return this.linkedinService.disconnect(req.authUser.id);
  }
}
