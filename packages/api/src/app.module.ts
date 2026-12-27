import { ThrottlerModule } from "@nestjs/throttler";
import { join } from "path";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AdminUsersModule } from "./admin-users/admin-users.module";
import { AdsModule } from "./ads/ads.module";
import { AnalyticsModule } from "./analytics/analytics.module";
import { AuthModule } from "./auth/auth.module";
import { BillingModule } from "./billing/billing.module";
import { BlogsModule } from "./blogs/blogs.module";
import { ChatModule } from "./chat/chat.module";
import { ContentModule } from "./content/content.module";
import { CreatorsModule } from "./creators/creators.module";
import { DestinationsModule } from "./destinations/destinations.module";
import { CommunitiesModule } from "./communities/communities.module";
import { AssessmentModule } from "./assessment/assessment.module";
import { GroupsModule } from "./groups/groups.module";
import { TrainingModule } from "./training/training.module";
import { AdmissionsModule } from "./admissions/admissions.module";
import { QuillModule } from "./quill/quill.module";
import { WritingModule } from "./writing/writing.module";
import { NotesModule } from "./notes/notes.module";
import { ReviewsModule } from "./reviews/reviews.module";
import { CounsellorsModule } from "./counsellors/counsellors.module";
import { FaqsModule } from "./faqs/faqs.module";
import { ProfileOpportunitiesModule } from "./profile-opportunities/profile-opportunities.module";
import { OpenRouterModule } from "./openrouter/openrouter.module";
import { ImagesModule } from "./images/images.module";
import { MaintenanceModule } from "./maintenance/maintenance.module";
import { SystemSettingsModule } from "./system-settings/system-settings.module";
import { RolesModule } from "./roles/roles.module";
import { UserAiModule } from "./user-ai/user-ai.module";
import { LinkedInModule } from "./linkedin/linkedin.module";
import { NewsletterModule } from "./newsletter/newsletter.module";
import { MeModule } from "./me/me.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProfessorsModule } from "./professors/professors.module";
import { SavedModule } from "./saved/saved.module";
import { ScholarshipsModule } from "./scholarships/scholarships.module";
import { ScrapeProxyModule } from "./services/scrape/scrape-proxy.module";
import { StorageModule } from "./storage/storage.module";
import { TrackerModule } from "./tracker/tracker.module";
import { TrackersModule } from "./trackers/trackers.module";
import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { Public } from "./common/decorators";
import { PrismaClient } from "@prisma/client";

@Controller()
class HealthController {
  constructor(private readonly prisma: PrismaClient) {}

  @Public()
  @Get("health")
  health() {
    return {
      ok: true,
      status: "healthy",
      name: "Finders",
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get("ready")
  async ready() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        ok: true,
        status: "ready",
        database: "connected",
        name: "Finders",
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        ok: false,
        status: "not_ready",
        database: "disconnected",
        name: "Finders",
        timestamp: new Date().toISOString(),
      });
    }
  }
}

// The bare address (http://localhost:4000/) answers too, so opening it in a browser
// shows whether the API and its database are up instead of a 404.
@Controller()
class RootController {
  constructor(private readonly prisma: PrismaClient) {}

  @Public()
  @Get()
  async root() {
    const database = await this.prisma.$queryRaw`SELECT 1`.then(() => "connected").catch(() => "disconnected");
    return {
      ok: database === "connected",
      service: "finders-api",
      database,
      uptimeSeconds: Math.round(process.uptime()),
      health: "/api/health",
      ready: "/api/ready",
    };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        join(__dirname, "../../../.env"),
        join(process.cwd(), "../../.env"),
        join(process.cwd(), ".env"),
      ],
    }),
    // Limits apply only where a handler asks for them with @Limit(n); see common/limits.ts.
    ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 120 }] }),
    PrismaModule,
    OpenRouterModule,
    StorageModule,
    AuthModule,
    MeModule,
    ScholarshipsModule,
    SavedModule,
    TrackerModule,
    ProfessorsModule,
    NotificationsModule,
    BlogsModule,
    CreatorsModule,
    DestinationsModule,
    CommunitiesModule,
    CounsellorsModule,
    ReviewsModule,
    QuillModule,
    WritingModule,
    NotesModule,
    AssessmentModule,
    GroupsModule,
    TrainingModule,
    AdmissionsModule,
    FaqsModule,
    ProfileOpportunitiesModule,
    AdsModule,
    AnalyticsModule,
    AdminUsersModule,
    ChatModule,
    BillingModule,
    ScrapeProxyModule,
    ContentModule,
    ImagesModule,
    MaintenanceModule,
    SystemSettingsModule,
    RolesModule,
    UserAiModule,
    LinkedInModule,
    NewsletterModule,
    TrackersModule,
  ],
  controllers: [HealthController, RootController],
})
export class AppModule {}
