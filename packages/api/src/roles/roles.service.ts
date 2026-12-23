import { TtlCache } from "../common/ttl-cache";
import { Injectable } from "@nestjs/common";
import { AppRole, PrismaClient, RolePermission } from "@prisma/client";

export type ModulePermission = {
  resource: string;
  label: string;
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
};

export const RESOURCES_LIST = [
  { resource: "overview", label: "Dashboard Overview" },
  { resource: "profile", label: "Profile & LinkedIn Knowledge" },
  { resource: "applications", label: "Applications Tracker" },
  { resource: "professors", label: "Professor Contacts" },
  { resource: "saved", label: "Saved Scholarships" },
  { resource: "writing", label: "Writing Studio (essays and resume)" },
  { resource: "manager", label: "Manager Tools" },
  { resource: "scholarships", label: "Scholarships Administration" },
  { resource: "users", label: "Users & Account Roles" },
  { resource: "system-settings", label: "System Settings" },
  { resource: "plans", label: "Plan Features" },
  { resource: "ads", label: "Ads Management" },
  { resource: "traffic", label: "Traffic Insights" },
  { resource: "roles", label: "Roles & Permissions" },
  { resource: "writing-questions", label: "Writing Questions for each fund" },
];

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaClient) {}

  getDefaultPermissions(role: AppRole): Record<string, { canView: boolean; canCreate: boolean; canUpdate: boolean; canDelete: boolean }> {
    const map: Record<string, { canView: boolean; canCreate: boolean; canUpdate: boolean; canDelete: boolean }> = {};
    for (const r of RESOURCES_LIST) {
      if (role === "super_admin" || role === "admin") {
        map[r.resource] = { canView: true, canCreate: true, canUpdate: true, canDelete: true };
      } else if (role === "manager") {
        const isManagerRes = ["overview", "profile", "applications", "professors", "saved", "writing", "manager", "scholarships"].includes(r.resource);
        const isTraffic = r.resource === "traffic";
        map[r.resource] = {
          canView: isManagerRes || isTraffic,
          canCreate: isManagerRes,
          canUpdate: isManagerRes,
          canDelete: isManagerRes,
        };
      } else {
        // user
        const isUserRes = ["overview", "profile", "applications", "professors", "saved", "writing"].includes(r.resource);
        map[r.resource] = {
          canView: isUserRes,
          canCreate: isUserRes,
          canUpdate: isUserRes,
          canDelete: isUserRes,
        };
      }
    }
    return map;
  }

  private readonly storedPermissions = new TtlCache<RolePermission[]>();

  async getRolePermissions(role: AppRole): Promise<ModulePermission[]> {
    const defaults = this.getDefaultPermissions(role);
    // Read on most signed-in requests, edited rarely: see TtlCache.
    const stored = await this.storedPermissions.get(role, () => this.prisma.rolePermission.findMany({ where: { role } }));
    const storedMap = new Map(stored.map((s) => [s.resource, s]));

    return RESOURCES_LIST.map((res) => {
      const dbVal = storedMap.get(res.resource);
      const def = defaults[res.resource];
      return {
        resource: res.resource,
        label: res.label,
        canView: dbVal ? dbVal.can_view : def.canView,
        canCreate: dbVal ? dbVal.can_create : def.canCreate,
        canUpdate: dbVal ? dbVal.can_update : def.canUpdate,
        canDelete: dbVal ? dbVal.can_delete : def.canDelete,
      };
    });
  }

  async getAllRolesPermissions(): Promise<Record<AppRole, ModulePermission[]>> {
    const [super_admin, admin, manager, user] = await Promise.all([
      this.getRolePermissions("super_admin"),
      this.getRolePermissions("admin"),
      this.getRolePermissions("manager"),
      this.getRolePermissions("user"),
    ]);
    return { super_admin, admin, manager, user };
  }

  async updateRolePermissions(
    role: AppRole,
    permissions: Array<{ resource: string; canView: boolean; canCreate: boolean; canUpdate: boolean; canDelete: boolean }>,
  ) {
    for (const p of permissions) {
      await this.prisma.rolePermission.upsert({
        where: { role_resource: { role, resource: p.resource } },
        create: {
          role,
          resource: p.resource,
          can_view: p.canView,
          can_create: p.canCreate,
          can_update: p.canUpdate,
          can_delete: p.canDelete,
        },
        update: {
          can_view: p.canView,
          can_create: p.canCreate,
          can_update: p.canUpdate,
          can_delete: p.canDelete,
        },
      });
    }
    this.storedPermissions.clear();
    return this.getRolePermissions(role);
  }

  async resetRolePermissions(role: AppRole) {
    await this.prisma.rolePermission.deleteMany({
      where: { role },
    });
    this.storedPermissions.clear();
    return this.getRolePermissions(role);
  }

  async getUserPermissions(roles: AppRole[]): Promise<Record<string, { canView: boolean; canCreate: boolean; canUpdate: boolean; canDelete: boolean }>> {
    const rolesToUse: AppRole[] = roles.length ? roles : ["user"];
    const allRolePerms = await Promise.all(rolesToUse.map((r) => this.getRolePermissions(r)));

    const merged: Record<string, { canView: boolean; canCreate: boolean; canUpdate: boolean; canDelete: boolean }> = {};
    for (const res of RESOURCES_LIST) {
      merged[res.resource] = { canView: false, canCreate: false, canUpdate: false, canDelete: false };
    }

    for (const permList of allRolePerms) {
      for (const p of permList) {
        if (!merged[p.resource]) {
          merged[p.resource] = { canView: false, canCreate: false, canUpdate: false, canDelete: false };
        }
        merged[p.resource].canView = merged[p.resource].canView || p.canView;
        merged[p.resource].canCreate = merged[p.resource].canCreate || p.canCreate;
        merged[p.resource].canUpdate = merged[p.resource].canUpdate || p.canUpdate;
        merged[p.resource].canDelete = merged[p.resource].canDelete || p.canDelete;
      }
    }

    return merged;
  }
}
