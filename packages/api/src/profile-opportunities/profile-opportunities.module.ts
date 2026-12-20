import { Module } from "@nestjs/common";
import { ProfileOpportunitiesController } from "./profile-opportunities.controller";

@Module({ controllers: [ProfileOpportunitiesController] })
export class ProfileOpportunitiesModule {}
