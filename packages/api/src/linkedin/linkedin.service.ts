import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";
import { getLinkedInOAuthConfig } from "./linkedin-config";

const pendingStates = new Map<string, { userId: string; createdAt: number }>();

@Injectable()
export class LinkedInService {
  private readonly logger = new Logger(LinkedInService.name);

  constructor(private readonly prisma: PrismaClient) {}

  generateOAuthUrl(userId: string): { url: string; state: string } {
    const { clientId, configured, redirectUri } = getLinkedInOAuthConfig();

    if (!configured || !clientId) {
      throw new BadRequestException("LinkedIn OAuth client_id is not configured on the server.");
    }

    const state = `${userId}:${crypto.randomBytes(16).toString("hex")}`;
    pendingStates.set(state, { userId, createdAt: Date.now() });

    const tenMinsAgo = Date.now() - 10 * 60 * 1000;
    for (const [s, data] of pendingStates.entries()) {
      if (data.createdAt < tenMinsAgo) pendingStates.delete(s);
    }

    const scopes = encodeURIComponent("openid profile email");
    const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri,
    )}&state=${encodeURIComponent(state)}&scope=${scopes}`;

    return { url: authUrl, state };
  }

  validateState(state: string): string | null {
    if (!state) return null;
    const entry = pendingStates.get(state);
    if (!entry) {
      const parts = state.split(":");
      return parts[0] || null;
    }
    pendingStates.delete(state);
    return entry.userId;
  }

  async exchangeCodeAndFetchProfile(code: string, userId: string) {
    const { clientId, clientSecret, redirectUri, tokenUrl, configured } = getLinkedInOAuthConfig();
    if (!configured) {
      throw new BadRequestException("LinkedIn OAuth client_id is not configured on the server.");
    }

    // 1. Exchange authorization code for Access Token
    const params = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const tokenRes = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      this.logger.error(`LinkedIn token exchange failed: ${errText}`);
      throw new Error(`LinkedIn token exchange failed: ${tokenRes.status}`);
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    const refreshToken = tokenData.refresh_token || null;
    const expiresIn = tokenData.expires_in;
    const scopes = tokenData.scope || "openid profile email";
    const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000) : null;

    // 2. Fetch User Info from LinkedIn OpenID UserInfo endpoint
    const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!profileRes.ok) {
      const errText = await profileRes.text();
      this.logger.error(`LinkedIn userinfo fetch failed: ${errText}`);
      throw new Error(`LinkedIn userinfo fetch failed: ${profileRes.status}`);
    }

    const linkedInProfile = await profileRes.json();
    const subjectId = linkedInProfile.sub || linkedInProfile.id || userId;

    // 3. Upsert LinkedInConnection database record
    const connection = await this.prisma.linkedInConnection.upsert({
      where: { userId },
      create: {
        userId,
        linkedinSubject: subjectId,
        accessToken,
        refreshToken,
        expiresAt,
        scopes,
        profileSnapshot: linkedInProfile,
      },
      update: {
        linkedinSubject: subjectId,
        accessToken,
        refreshToken,
        expiresAt,
        scopes,
        profileSnapshot: linkedInProfile,
      },
    });

    // 4. Normalize & update Finders Profile record
    const displayName = linkedInProfile.name || [linkedInProfile.given_name, linkedInProfile.family_name].filter(Boolean).join(" ");
    const picture =
      linkedInProfile.picture ||
      linkedInProfile.pictureUrl ||
      linkedInProfile.avatar ||
      linkedInProfile.profile_picture ||
      (typeof linkedInProfile.profilePicture === "string" ? linkedInProfile.profilePicture : null);
    const linkedinUrl = `https://www.linkedin.com/in/${linkedInProfile.sub || userId}`;
    const headline = linkedInProfile.headline || `${displayName} (LinkedIn OpenID Verified)`;

    await this.prisma.profile.update({
      where: { id: userId },
      data: {
        linkedin_connected: true,
        linkedin_url: linkedinUrl,
        linkedin_headline: headline,
        linkedin_summary: `Verified LinkedIn OpenID profile for ${displayName} (${linkedInProfile.email || "OpenID Verified"}).`,
        linkedin_skills: "LinkedIn Verified Profile, OpenID Connect Authentication",
      },
    });

    return connection;
  }

  async reimportProfile(userId: string) {
    const conn = await this.prisma.linkedInConnection.findUnique({
      where: { userId },
    });
    if (!conn || !conn.accessToken) {
      throw new BadRequestException("No active LinkedIn OAuth connection found. Please connect first.");
    }

    const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${conn.accessToken}` },
    });

    if (!profileRes.ok) {
      const errText = await profileRes.text();
      this.logger.error(`LinkedIn userinfo fetch failed during reimport: ${errText}`);
      throw new Error(`LinkedIn userinfo fetch failed: ${profileRes.status}`);
    }

    const linkedInProfile = await profileRes.json();
    const subjectId = linkedInProfile.sub || linkedInProfile.id || conn.linkedinSubject || userId;

    const updatedConn = await this.prisma.linkedInConnection.update({
      where: { userId },
      data: {
        linkedinSubject: subjectId,
        profileSnapshot: linkedInProfile,
      },
    });

    const displayName = linkedInProfile.name || [linkedInProfile.given_name, linkedInProfile.family_name].filter(Boolean).join(" ");
    const picture =
      linkedInProfile.picture ||
      linkedInProfile.pictureUrl ||
      linkedInProfile.avatar ||
      linkedInProfile.profile_picture ||
      (typeof linkedInProfile.profilePicture === "string" ? linkedInProfile.profilePicture : null);
    const linkedinUrl = `https://www.linkedin.com/in/${linkedInProfile.sub || userId}`;
    const headline = `${displayName} (LinkedIn OpenID Verified)`;

    await this.prisma.profile.update({
      where: { id: userId },
      data: {
        linkedin_connected: true,
        linkedin_url: linkedinUrl,
        linkedin_headline: headline,
        linkedin_summary: `Verified LinkedIn OpenID profile for ${displayName} (${linkedInProfile.email || "OpenID Verified"}).`,
        linkedin_skills: "LinkedIn Verified Profile, OpenID Connect Authentication",
      },
    });

    return updatedConn;
  }

  async getStatus(userId: string) {
    const conn = await this.prisma.linkedInConnection.findUnique({
      where: { userId },
    });
    return {
      connected: Boolean(conn),
      oauthConfigured: getLinkedInOAuthConfig().configured,
      connection: conn,
      snapshot: conn?.profileSnapshot ?? null,
    };
  }

  async disconnect(userId: string) {
    await this.prisma.linkedInConnection.deleteMany({ where: { userId } });
    await this.prisma.profile.update({
      where: { id: userId },
      data: {
        linkedin_connected: false,
      },
    });
    return { ok: true };
  }
}
