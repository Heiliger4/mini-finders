import { ownStorageHosts, safeFetch, UnsafeUrlError } from "../common/safe-fetch";
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { Response } from "express";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { BeforePasswordChange, Public } from "../common/decorators";
import { Limit } from "../common/limits";
import { FileInterceptor } from "@nestjs/platform-express";
import { imageUpload } from "../common/upload";
import { PrismaClient, AppRole } from "@prisma/client";
import { isAdmin, isManager, isSuperAdmin } from "../common/roles";
import { FeaturesService } from "../billing/features.service";
import { StorageService } from "../storage/storage.service";
import { RolesService } from "../roles/roles.service";
import { readSessionToken, SessionSecurityService } from "../auth/session-security.service";

const PROXY_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);

@Controller("me")
export class MeController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly storage: StorageService,
    private readonly features: FeaturesService,
    private readonly rolesService: RolesService,
    private readonly sessions: SessionSecurityService,
  ) {}

  @Public()
  @Get("avatar-proxy")
  async proxyAvatar(@Query("url") rawUrl: string, @Res() res: Response) {
    if (!rawUrl) return res.status(400).send("Missing url parameter");
    try {
      const decodedUrl = decodeURIComponent(rawUrl);
      // Public endpoint: only public addresses (plus our own storage), only real images.
      const upstreamRes = await safeFetch(
        decodedUrl,
        {
          signal: AbortSignal.timeout(10_000),
          headers: {
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
            Accept: "image/avif,image/webp,image/apng,image/*;q=0.8",
          },
        },
        { allowHosts: ownStorageHosts() },
      );

      if (!upstreamRes.ok) {
        return res.status(upstreamRes.status).send("Upstream image fetch failed");
      }

      // Pass through pictures only. Anything else (a web page, an SVG with script in it)
      // would be served from our own address and could run in a visitor's browser.
      const contentType = (upstreamRes.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!PROXY_IMAGE_TYPES.has(contentType)) return res.status(415).send("Not an image");
      const buffer = Buffer.from(await upstreamRes.arrayBuffer());
      if (buffer.length > 5_242_880) return res.status(413).send("Image is too large");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");

      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400");
      return res.send(buffer);
    } catch (err) {
      if (err instanceof UnsafeUrlError) return res.status(400).send("That image address is not allowed");
      return res.status(500).send("Error proxying image");
    }
  }

  @BeforePasswordChange()
  @Get()
  async me(@Req() req: { authUser: { id: string }; roles: string[]; postsAsSelf?: boolean; memberships?: Array<{ community_id: string; role: string }> }) {
    let [user, profile, entitlements, subscription] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: req.authUser.id } }),
      this.prisma.profile.findUnique({ where: { id: req.authUser.id } }),
      this.features.forUser(req.authUser.id, req.roles),
      this.prisma.subscription.findFirst({
        where: { user_id: req.authUser.id, status: "active" },
        orderBy: { created_at: "desc" },
      }),
    ]);

    if (!profile && user) {
      const fullName = user.name || user.email || "User";
      const given = user.givenName ?? (fullName ? fullName.split(" ")[0] : null);
      const family = user.familyName ?? (fullName ? fullName.split(" ").slice(1).join(" ") || null : null);
      profile = await this.prisma.profile.upsert({
        where: { id: user.id },
        create: {
          id: user.id,
          full_name: fullName,
          given_name: given,
          family_name: family,
          avatar_url: user.image ?? null,
          locale: user.locale ?? null,
          hosted_domain: user.hostedDomain ?? null,
        },
        update: {},
      }).catch(() => null);
    }

    const teams = (req.memberships ?? []).map((m) => m.community_id);
    const [counsellor, testOrgs, communities] = await Promise.all([
      this.prisma.counsellorProfile.findUnique({ where: { user_id: req.authUser.id }, select: { user_id: true } }),
      this.prisma.testOrg.count({ where: { owner_id: req.authUser.id } }),
      this.prisma.profile.findMany({ where: { id: { in: teams } }, select: { id: true, full_name: true, avatar_url: true } }),
    ]);
    const permissions = await this.rolesService.getUserPermissions((req.roles ?? []) as AppRole[]);

    return {
      user: user
        ? {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            emailVerified: user.emailVerified,
            givenName: user.givenName,
            familyName: user.familyName,
            locale: user.locale,
            hostedDomain: user.hostedDomain,
            createdAt: user.createdAt,
          }
        : null,
      profile,
      roles: req.roles,
      permissions,
      isSuperAdmin: isSuperAdmin(req.roles),
      isAdmin: isAdmin(req.roles),
      isManager: isManager(req.roles),
      isCounsellor: Boolean(counsellor),
      hasTestOrg: testOrgs > 0,
      mustChangePassword: Boolean(user?.mustChangePassword),
      postsAsSelf: Boolean(req.postsAsSelf),
      communities: (req.memberships ?? []).map((m) => {
        const c = communities.find((p) => p.id === m.community_id);
        return { id: m.community_id, name: c?.full_name ?? "Community", avatar: c?.avatar_url ?? null, role: m.role };
      }),
      plan: isAdmin(req.roles) ? null : entitlements.plan,
      features: entitlements,
      featureModes: await this.features.modes(),
      subscription: isAdmin(req.roles) ? null : subscription,
    };
  }

  @Patch("profile")
  async updateProfile(
    @Req() req: { authUser: { id: string } },
    @Body()
    body: {
      full_name?: string;
      country?: string;
      study_level?: string;
      field_of_study?: string;
      bio?: string;
      linkedin_url?: string;
      linkedin_headline?: string;
      linkedin_summary?: string;
      linkedin_experience?: string;
      linkedin_education?: string;
      linkedin_skills?: string;
      linkedin_connected?: boolean;
    },
  ) {
    return this.prisma.profile.update({
      where: { id: req.authUser.id },
      data: {
        full_name: body.full_name,
        country: body.country,
        study_level: body.study_level,
        field_of_study: body.field_of_study,
        bio: body.bio,
        linkedin_url: body.linkedin_url,
        linkedin_headline: body.linkedin_headline,
        linkedin_summary: body.linkedin_summary,
        linkedin_experience: body.linkedin_experience,
        linkedin_education: body.linkedin_education,
        linkedin_skills: body.linkedin_skills,
        linkedin_connected: body.linkedin_connected,
      },
    });
  }

  @Post("avatar")
  @UseInterceptors(FileInterceptor("file", imageUpload))
  async avatar(
    @Req() req: { authUser: { id: string } },
    @UploadedFile() file: Express.Multer.File,
  ) {
    const existingProfile = await this.prisma.profile.findUnique({
      where: { id: req.authUser.id },
      select: { avatar_url: true },
    });

    const { url } = await this.storage.uploadAvatar(req.authUser.id, file);

    if (existingProfile?.avatar_url && existingProfile.avatar_url !== url) {
      void this.storage.deleteByUrl(existingProfile.avatar_url).catch(() => {});
    }

    const updatedProfile = await this.prisma.profile.update({
      where: { id: req.authUser.id },
      data: { avatar_url: url },
    });
    await this.prisma.user.update({
      where: { id: req.authUser.id },
      data: { image: url },
    });
    return updatedProfile;
  }

  // First sign-in with a temporary password. Anyone else changes theirs through the email link.
  @BeforePasswordChange()
  @Limit(10)
  @Post("first-password")
  async firstPassword(@Req() req: { authUser: { id: string }; headers: { cookie?: string } }, @Body() body: { password?: string }) {
    const id = req.authUser.id;
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length < 8 || password.length > 128) throw new BadRequestException("Use 8 to 128 characters.");
    const user = await this.prisma.user.findUnique({ where: { id }, select: { mustChangePassword: true, accounts: { where: { providerId: "credential" }, select: { id: true, password: true } } } });
    if (!user?.mustChangePassword) throw new BadRequestException("You already chose your password.");
    const account = user.accounts[0];
    if (account?.password && (await verifyPassword({ hash: account.password, password }))) throw new BadRequestException("Choose a password that is different from the temporary one.");
    const hash = await hashPassword(password);
    await this.prisma.$transaction([
      this.prisma.account.updateMany({ where: { userId: id, providerId: "credential" }, data: { password: hash } }),
      this.prisma.user.update({ where: { id }, data: { mustChangePassword: false } }),
    ]);
    // Whoever else has used the temporary password is signed out.
    await this.sessions.revokeUserSessions(id, "password_changed", readSessionToken(req.headers.cookie) ?? undefined);
    return { ok: true };
  }

  @Post("password-reset")
  async reset(@Req() req: { authUser: { email: string } }) {
    return { ok: true, email: req.authUser.email };
  }

  @Delete()
  @HttpCode(204)
  async deleteAccount(@Req() req: { authUser: { id: string } }, @Res({ passthrough: true }) res: Response) {
    await this.sessions.revokeUserSessions(req.authUser.id, "account_deleted");
    this.sessions.clearSessionCookie(res);
    await this.prisma.profile.deleteMany({ where: { id: req.authUser.id } });
    await this.prisma.account.deleteMany({ where: { userId: req.authUser.id } });
    await this.prisma.user.delete({ where: { id: req.authUser.id } });
  }
}
