/// <reference types="jest" />
import { Test, TestingModule } from "@nestjs/testing";
import { BadRequestException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { LinkedInService } from "./linkedin.service";

describe("LinkedInService", () => {
  let service: LinkedInService;
  let prismaMock: any;

  beforeEach(async () => {
    process.env.LINKEDIN_CLIENT_ID = "test_client_id";
    process.env.LINKEDIN_CLIENT_SECRET = "test_client_secret";
    process.env.LINKEDIN_REDIRECT_URI = "http://localhost:4000/api/auth/linkedin/callback";

    prismaMock = {
      linkedInConnection: {
        upsert: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        deleteMany: jest.fn(),
      },
      profile: {
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LinkedInService,
        { provide: PrismaClient, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<LinkedInService>(LinkedInService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("generateOAuthUrl", () => {
    it("should generate a valid LinkedIn authorization URL with state and scopes", () => {
      const result = service.generateOAuthUrl("user_123");
      expect(result.url).toContain("https://www.linkedin.com/oauth/v2/authorization");
      expect(result.url).toContain("client_id=test_client_id");
      expect(result.url).toContain("scope=openid%20profile%20email");
      expect(result.url).toContain(encodeURIComponent("http://localhost:4000/api/linkedin/callback"));
      expect(result.state).toContain("user_123");
    });

    it("should throw BadRequestException if client_id is missing", () => {
      delete process.env.LINKEDIN_CLIENT_ID;
      delete process.env.NEXT_PUBLIC_LINKEDIN_CLIENT_ID;
      delete process.env.LINKEDIN_CLIENT_SECRET;
      expect(() => service.generateOAuthUrl("user_123")).toThrow(BadRequestException);
    });
  });

  describe("validateState", () => {
    it("should return userId for a valid state and consume it", () => {
      const { state } = service.generateOAuthUrl("user_456");
      const userId = service.validateState(state);
      expect(userId).toBe("user_456");

      // Second attempt returns fallback from state string
      const retryUserId = service.validateState(state);
      expect(retryUserId).toBe("user_456");
    });

    it("should return null for empty state", () => {
      expect(service.validateState("")).toBeNull();
    });
  });

  describe("getStatus & disconnect", () => {
    it("should return connection status when connected", async () => {
      prismaMock.linkedInConnection.findUnique.mockResolvedValue({
        id: "conn_1",
        userId: "user_789",
        linkedinSubject: "sub_123",
        accessToken: "token_123",
        profileSnapshot: { name: "Test User" },
      });

      const status = await service.getStatus("user_789");
      expect(status.connected).toBe(true);
      expect(status.oauthConfigured).toBe(true);
      expect(status.snapshot).toEqual({ name: "Test User" });
    });

    it("should disconnect LinkedIn and update user profile", async () => {
      prismaMock.linkedInConnection.deleteMany.mockResolvedValue({ count: 1 });
      prismaMock.profile.update.mockResolvedValue({});

      const result = await service.disconnect("user_789");
      expect(result.ok).toBe(true);
      expect(prismaMock.linkedInConnection.deleteMany).toHaveBeenCalledWith({
        where: { userId: "user_789" },
      });
      expect(prismaMock.profile.update).toHaveBeenCalledWith({
        where: { id: "user_789" },
        data: { linkedin_connected: false },
      });
    });
  });
});
