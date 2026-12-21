import { BadRequestException, Body, Controller, Get, Patch, Post, Req, UnauthorizedException, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { documentUpload, readDocument } from "../common/read-document";
import { UserAiService, UserAiDocCard } from "./user-ai.service";

@Controller("user/ai-settings")
export class UserAiController {
  constructor(private readonly service: UserAiService) {}

  @Get()
  async getMyAiSetting(@Req() req: { authUser?: { id: string } }) {
    if (!req.authUser?.id) throw new UnauthorizedException("Sign in required");
    return this.service.getUserAiSetting(req.authUser.id);
  }

  /** The words in a file. Nothing is kept here: the page saves them with the other documents. */
  @Post("read")
  @UseInterceptors(FileInterceptor("file", documentUpload))
  async read(@Req() req: { authUser?: { id: string } }, @UploadedFile() file?: Express.Multer.File) {
    if (!req.authUser?.id) throw new UnauthorizedException("Sign in required");
    if (!file?.buffer?.length) throw new BadRequestException("Choose a file first.");
    return { text: await readDocument(file.buffer, 50_000) };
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
