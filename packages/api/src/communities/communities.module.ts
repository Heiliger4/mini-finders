import { Global, Module } from "@nestjs/common";
import { CommunitiesController } from "./communities.controller";
import { HistoryService } from "./history.service";
import { OnboardingController } from "./onboarding.controller";

// Global: every controller that saves a post writes to the history.
@Global()
@Module({ controllers: [CommunitiesController, OnboardingController], providers: [HistoryService], exports: [HistoryService] })
export class CommunitiesModule {}
