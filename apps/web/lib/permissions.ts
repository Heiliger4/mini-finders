import type { Me } from "@/lib/types";

export type PermissionFlags = {
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
};

const TAB_RESOURCE: Record<string, string> = {
  overview: "overview",
  profile: "profile",
  tracker: "applications",
  applications: "applications",
  professors: "professors",
  saved: "saved",
  writing: "writing",
  "writing-questions": "writing-questions",
  manager: "manager",
  onboarding: "users",
  reviews: "users",
  "test-orgs": "users",
  knowledge: "scholarships",
  users: "users",
  auth: "users",
  roles: "roles",
  scholarships: "scholarships",
  plans: "plans",
  ads: "ads",
  traffic: "traffic",
  "system-settings": "system-settings",
  subscribers: "subscribers",
};

const ADMIN_RESOURCES = new Set([
  "subscribers",
  "users",
  "roles",
  "plans",
  "ads",
  "traffic",
  "system-settings",
  "scholarships",
  "writing-questions",
]);

export function canViewResource(me: Me | null | undefined, resource: string) {
  if (!me) return false;
  if (resource === "scholarships") return Boolean(me.isSuperAdmin || me.roles?.includes("super_admin"));
  const entry = me.permissions?.[resource];
  if (entry) return Boolean(entry.canView);
  if (ADMIN_RESOURCES.has(resource)) return Boolean(me.isAdmin);
  if (resource === "manager") return Boolean(me.isManager);
  return true;
}

export function canViewTab(me: Me | null | undefined, tab: string) {
  if (!tab || ["ai", "ai-settings", "billing", "messages", "sessions", "my-reviews", "admission", "groups", "notes"].includes(tab)) return true;
  if (tab === "counsellor") return Boolean(me?.isCounsellor);
  if (tab === "community") return Boolean(me?.communities?.length);
  const resource = TAB_RESOURCE[tab];
  if (resource) return canViewResource(me, resource);
  return canViewResource(me, "applications");
}
