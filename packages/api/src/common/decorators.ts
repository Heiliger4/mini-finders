import { SetMetadata } from "@nestjs/common";
import { IS_PUBLIC, OPTIONAL_AUTH, PERMISSION_KEY, ROLES_KEY } from "./tokens";

export const Public = () => SetMetadata(IS_PUBLIC, true);
export const OptionalAuth = () => SetMetadata(OPTIONAL_AUTH, true);
export const Roles = (...roles: Array<"admin" | "user" | "manager" | "super_admin">) =>
  SetMetadata(ROLES_KEY, roles);

export type PermissionAction = "view" | "create" | "update" | "delete";
export const Permission = (resource: string, action?: PermissionAction) =>
  SetMetadata(PERMISSION_KEY, { resource, action });
