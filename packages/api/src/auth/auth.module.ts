import { Global, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { RolesModule } from "../roles/roles.module";
import { PermissionsGuard } from "./permissions.guard";
import { RolesGuard, SessionGuard } from "./guards";
import { SessionSecurityService } from "./session-security.service";

@Global()
@Module({
  imports: [RolesModule],
  providers: [
    SessionSecurityService,
    SessionGuard,
    RolesGuard,
    PermissionsGuard,
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
  exports: [SessionSecurityService],
})
export class AuthModule {}
