import { Body, Controller, Get, Param, Patch, Post, Req } from "@nestjs/common";
import { AppRole } from "@prisma/client";
import { Roles } from "../common/decorators";
import { RolesService } from "./roles.service";

@Controller()
export class RolesController {
  constructor(private readonly service: RolesService) {}

  @Get("roles/permissions/me")
  async getMyPermissions(@Req() req: { roles?: AppRole[] }) {
    const roles = req.roles ?? [];
    return this.service.getUserPermissions(roles);
  }

  @Roles("admin")
  @Get("admin/roles/permissions")
  async getAllRolePermissions() {
    return this.service.getAllRolesPermissions();
  }

  @Roles("admin")
  @Get("admin/roles/permissions/:role")
  async getRolePermissions(@Param("role") role: AppRole) {
    return this.service.getRolePermissions(role);
  }

  @Roles("admin")
  @Patch("admin/roles/permissions/:role")
  async updateRolePermissions(
    @Param("role") role: AppRole,
    @Body()
    body: {
      permissions: Array<{
        resource: string;
        canView: boolean;
        canCreate: boolean;
        canUpdate: boolean;
        canDelete: boolean;
      }>;
    },
  ) {
    return this.service.updateRolePermissions(role, body.permissions ?? []);
  }

  @Roles("admin")
  @Post("admin/roles/permissions/:role/reset")
  async resetRolePermissions(@Param("role") role: AppRole) {
    return this.service.resetRolePermissions(role);
  }
}
