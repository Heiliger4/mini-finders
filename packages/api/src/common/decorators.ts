import { SetMetadata } from "@nestjs/common";
import { BEFORE_PASSWORD, IS_PUBLIC, OPTIONAL_AUTH, PERMISSION_KEY, ROLES_KEY } from "./tokens";

export const Public = () => SetMetadata(IS_PUBLIC, true);
export const OptionalAuth = () => SetMetadata(OPTIONAL_AUTH, true);
/** Open to someone who still has to replace their temporary password. */
export const BeforePasswordChange = () => SetMetadata(BEFORE_PASSWORD, true);
export const Roles = (...roles: Array<"admin" | "user" | "manager" | "super_admin">) =>
  SetMetadata(ROLES_KEY, roles);

export type PermissionAction = "view" | "create" | "update" | "delete";
export const Permission = (resource: string, action?: PermissionAction) =>
  SetMetadata(PERMISSION_KEY, { resource, action });
