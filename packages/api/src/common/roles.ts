import type { User } from "@prisma/client";

export type AuthUser = Pick<User, "id" | "email" | "name" | "image">;

export type RequestAuth = {
  authUser?: AuthUser;
  roles: string[];
};

export function isSuperAdmin(roles: string[] = []) {
  return roles.includes("super_admin");
}

export function isAdmin(roles: string[] = []) {
  return roles.includes("super_admin") || roles.includes("admin");
}

export function isManager(roles: string[] = []) {
  return roles.includes("manager") || isAdmin(roles);
}
