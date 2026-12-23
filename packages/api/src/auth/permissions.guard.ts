import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AppRole } from "@prisma/client";
import { IS_PUBLIC, PERMISSION_KEY, ROLES_KEY } from "../common/tokens";
import type { PermissionAction } from "../common/decorators";
import { isSuperAdmin } from "../common/roles";
import { RolesService } from "../roles/roles.service";

function actionFromMethod(method: string): PermissionAction {
  switch (method.toUpperCase()) {
    case "POST":
      return "create";
    case "PATCH":
    case "PUT":
      return "update";
    case "DELETE":
      return "delete";
    default:
      return "view";
  }
}

export function resourceForPath(path: string): string | null {
  const p = path.split("?")[0];
  if (["/admin/onboarding", "/admin/reviews", "/admin/test-orgs", "/admin/admissions"].some((x) => p.includes(x))) return "users";
  if (p.includes("/admin/users") || p.includes("/admin/auth")) return "users";
  if (p.includes("/admin/roles")) return "roles";
  if (p.includes("/admin/plans")) return "plans";
  if (p.includes("/admin/ads")) return "ads";
  if (p.includes("/admin/stats") || p.includes("/admin/traffic")) return "traffic";
  if (p.includes("/admin/system-settings")) return "system-settings";
  if (p.includes("/admin/scrape")) return "scholarships";
  if (p.includes("/trackers/admin")) return "applications";
  if (p.includes("/admin/knowledge")) return "scholarships";
  if (p.includes("/admin/writing-questions")) return "writing-questions";
  if (p.includes("/admin/scholarships")) return "scholarships";
  if (/\/scholarships(\/|$)/.test(p) && !/\/(view|content|image|related|stats)/.test(p)) {
    return "scholarships";
  }
  if (p.includes("/me/blogs") || /\/blogs(\/|$)/.test(p)) return "manager";
  if (p.includes("/destinations")) return "manager";
  if (p.includes("/uploads")) return "manager";
  return null;
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly roles: RolesService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    const explicit = this.reflector.getAllAndOverride<{ resource: string; action?: PermissionAction }>(
      PERMISSION_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );

    if (!requiredRoles?.length && !explicit) return true;

    const req = ctx.switchToHttp().getRequest();
    const roles: string[] = req.roles ?? [];
    if (isSuperAdmin(roles)) return true;

    const path = req.originalUrl || req.url || "";
    const resource = explicit?.resource || resourceForPath(path);
    if (!resource) return true;

    const action = explicit?.action || actionFromMethod(req.method || "GET");
    const permissions = await this.roles.getUserPermissions(roles as AppRole[]);
    const entry = permissions[resource];
    const allowed =
      action === "view"
        ? entry?.canView
        : action === "create"
          ? entry?.canCreate
          : action === "update"
            ? entry?.canUpdate
            : entry?.canDelete;

    if (!allowed) {
      throw new ForbiddenException(`Missing ${action} permission for ${resource}.`);
    }
    return true;
  }
}
