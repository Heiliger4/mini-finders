import { CustomSelect } from "@/components/ui/custom-select";

import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { RotateCcw, Save, Check, Crown, Briefcase, UserCheck, SlidersHorizontal, LayoutDashboard, UserRound, BookOpen, GraduationCap, PenLine, Users, Shield, Sparkles, Megaphone, BarChart3, Lock, FileText, CreditCard, Settings as SettingsIcon, Eye, Plus, Pencil, Trash2 } from "lucide-react";
import { TableSkeleton } from "@/components/ui/skeleton";

export type RoleType = "super_admin" | "admin" | "manager" | "user";

export type ModulePermission = {
  resource: string;
  label: string;
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
};

const ROLES: Array<{
  id: RoleType;
  label: string;
  tag?: string;
  description: string;
  icon: React.ElementType;
}> = [
  {
    id: "super_admin",
    label: "Super Admin",
    tag: "ROOT",
    description: "Highest level authority. Unlimited platform access and staff control.",
    icon: Sparkles,
  },
  {
    id: "admin",
    label: "Admin",
    tag: "FULL",
    description: "Full system administration and catalogue configuration.",
    icon: Crown,
  },
  {
    id: "manager",
    label: "Moderator",
    description: "Manage group staff, pipeline, and cases.",
    icon: Shield,
  },
  {
    id: "user",
    label: "Staff",
    description: "Follow up assigned applicants.",
    icon: UserCheck,
  },
];

const MODULE_ICONS: Record<string, React.ElementType> = {
  overview: LayoutDashboard,
  profile: UserRound,
  applications: Briefcase,
  professors: GraduationCap,
  saved: BookOpen,
  manager: PenLine,
  scholarships: BookOpen,
  users: Users,
  "system-settings": SettingsIcon,
  plans: CreditCard,
  ads: Megaphone,
  traffic: BarChart3,
  roles: Lock,
  notes: FileText,
};

export function RoleManagementAdmin() {
  const qc = useQueryClient();
  const [selectedRole, setSelectedRole] = useState<RoleType>("manager");
  const [localPerms, setLocalPerms] = useState<ModulePermission[]>([]);
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ["admin-roles-permissions"],
    queryFn: () => api<Record<RoleType, ModulePermission[]>>("/admin/roles/permissions"),
  });

  useEffect(() => {
    if (query.data && query.data[selectedRole]) {
      setLocalPerms(JSON.parse(JSON.stringify(query.data[selectedRole])));
    }
  }, [query.data, selectedRole]);

  function togglePerm(resource: string, field: "canView" | "canCreate" | "canUpdate" | "canDelete") {
    setLocalPerms((prev) =>
      prev.map((item) => {
        if (item.resource !== resource) return item;
        const next = { ...item, [field]: !item[field] };
        // If unchecking view, uncheck create/update/delete as well
        if (field === "canView" && !next.canView) {
          next.canCreate = false;
          next.canUpdate = false;
          next.canDelete = false;
        }
        // If checking create/update/delete, auto-check view
        if (field !== "canView" && next[field]) {
          next.canView = true;
        }
        return next;
      })
    );
  }

  async function handleSave() {
    try {
      setSaving(true);
      await api(`/admin/roles/permissions/${selectedRole}`, {
        method: "PATCH",
        body: JSON.stringify({ permissions: localPerms }),
      });
      await qc.invalidateQueries({ queryKey: ["admin-roles-permissions"] });
      await qc.invalidateQueries({ queryKey: ["my-permissions"] });
      toast.success(`Permissions updated for ${selectedRole.toUpperCase()} role!`);
    } catch {
      toast.error("Failed to update role permissions.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    try {
      setSaving(true);
      const res = await api<ModulePermission[]>(`/admin/roles/permissions/${selectedRole}/reset`, {
        method: "POST",
      });
      setLocalPerms(res);
      await qc.invalidateQueries({ queryKey: ["admin-roles-permissions"] });
      await qc.invalidateQueries({ queryKey: ["my-permissions"] });
      toast.success(`Reset ${selectedRole.toUpperCase()} permissions to default.`);
    } catch {
      toast.error("Failed to reset role permissions.");
    } finally {
      setSaving(false);
    }
  }

  const isDirty =
    query.data &&
    JSON.stringify(query.data[selectedRole] ?? []) !== JSON.stringify(localPerms);

  if (query.isLoading) return <TableSkeleton rows={8} />;

  const activeRoleConfig = ROLES.find((r) => r.id === selectedRole)!;

  return (
    <div className="space-y-6">
      {/* Mobile-Only Horizontal Role Selector Pills */}
      <div className="flex lg:hidden overflow-x-auto gap-2 pb-2 no-scrollbar">
        {ROLES.map((role) => {
          const Icon = role.icon;
          const isSelected = role.id === selectedRole;
          return (
            <button
              key={role.id}
              onClick={() => setSelectedRole(role.id)}
              className={`flex items-center gap-2 shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors border cursor-pointer ${
                isSelected
                  ? "border-primary/50 bg-primary-soft text-primary shadow-sm"
                  : "border-border/40 bg-card text-muted-foreground hover:bg-muted"
              }`}
            >
              <Icon className="size-4 text-primary" />
              <span>{role.label}</span>
              {role.tag && (
                <span className="rounded bg-primary-muted px-1 py-0.2 text-[11px] font-black text-primary">
                  {role.tag}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Left Side: Roles Selector Card Container (Visible on lg screens) */}
        <div className="hidden lg:block">
          <div className="rounded-2xl border border-primary-border bg-card p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">Roles</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Select a role to manage its permissions.</p>
            </div>

            <div className="space-y-2.5">
              {ROLES.map((role) => {
                const Icon = role.icon;
                const isSelected = role.id === selectedRole;
                return (
                  <button
                    key={role.id}
                    onClick={() => setSelectedRole(role.id)}
                    className={`group w-full text-left rounded-xl p-3.5 transition-colors duration-200 cursor-pointer border ${
                      isSelected
                        ? "border-primary/50 bg-primary-soft shadow-lg ring-1 ring-primary/30"
                        : "border-border/30 bg-background/30 hover:border-border/60 hover:bg-background"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`grid size-10 shrink-0 place-items-center rounded-xl border transition-colors ${
                          isSelected
                            ? "border-primary/50 bg-primary-muted text-primary"
                            : "border-border/50 bg-muted/40 text-muted-foreground group-hover:text-foreground"
                        }`}
                      >
                        <Icon className="size-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-foreground">{role.label}</span>
                          {role.tag && (
                            <span className="rounded bg-primary-muted px-1.5 py-0.5 text-[11px] font-black text-primary">
                              {role.tag}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{role.description}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Edit role permissions Matrix Card */}
        <div className="rounded-2xl border border-primary-border bg-card p-3.5 sm:p-6 space-y-4 sm:space-y-5 min-w-0 max-w-full overflow-hidden">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 border-b border-border/40 pb-4 sm:pb-5">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="flex size-9 sm:size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary border border-primary-border mt-0.5 sm:mt-0">
                <Shield className="size-4.5 sm:size-5.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-foreground truncate">Edit role permissions</h3>
                  {/* Role Dropdown Selector Pill */}
                  <CustomSelect
                    value={selectedRole}
                    onChange={(val) => setSelectedRole(val as RoleType)}
                    options={ROLES.map((r) => ({ value: r.id, label: r.label }))}
                    className="border-primary-border bg-primary-soft text-primary hover:bg-primary-muted text-xs h-7 px-2.5"
                  />
                </div>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5 line-clamp-1 sm:line-clamp-none">
                  Configure module capabilities for each role.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() => void handleReset()}
                disabled={saving}
                className="h-8.5 sm:h-9 w-full sm:w-auto rounded-xl border-border/50 bg-background/40 text-xs font-medium text-muted-foreground hover:border-primary-border hover:text-foreground transition-colors justify-center px-2 sm:px-3"
              >
                <RotateCcw className="size-3.5 mr-1 sm:mr-1.5" />
                Reset
              </Button>
              <Button
                size="sm"
                onClick={() => void handleSave()}
                disabled={saving || !isDirty}
                className={`h-8.5 sm:h-9 w-full sm:w-auto rounded-xl px-3 sm:px-5 text-xs font-semibold transition-colors shadow-md  justify-center ${
                  isDirty
                    ? "bg-primary text-primary-foreground font-bold hover:bg-primary/90 "
                    : "bg-primary-muted text-primary-foreground/60 opacity-60"
                }`}
              >
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </div>

          {/* Module Actions Info Banner with Legend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-muted-foreground gap-2 px-0.5">
            <div className="text-xs">
              Modules & actions for <strong className="text-foreground capitalize">{activeRoleConfig.label}</strong>
            </div>

            {/* Allowed / Not allowed Legend */}
            <div className="flex items-center gap-3 sm:gap-4 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="grid size-4 place-items-center rounded bg-primary text-primary-foreground">
                  <Check className="size-3 stroke-[3]" />
                </span>
                <span className="text-primary font-medium">Allowed</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-4 rounded border border-border/60 bg-background/50" />
                <span className="text-muted-foreground">Not allowed</span>
              </div>
            </div>
          </div>

          {/* Permissions Matrix Table with Touch Scroll & Clearance for Floating UI */}
          <div className="overflow-x-auto rounded-xl border border-border/40 bg-background/40 w-full min-w-0 touch-pan-x no-scrollbar pb-16 sm:pb-0">
            <table className="w-full text-left text-xs min-w-[340px] sm:min-w-[520px]">
              <thead>
                <tr className="border-b border-border/40 bg-muted/20 text-[11px] sm:text-[11px] font-bold text-muted-foreground/80">
                  <th className="py-2.5 sm:py-3 px-2 sm:px-4">Module</th>
                  <th className="py-2.5 sm:py-3 px-1 sm:px-4 text-center">
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="size-3.5 text-primary" aria-hidden />
                      <span className="max-sm:sr-only">View</span>
                    </span>
                  </th>
                  <th className="py-2.5 sm:py-3 px-1 sm:px-4 text-center">
                    <span className="inline-flex items-center gap-1.5">
                      <Plus className="size-3.5 text-primary" aria-hidden />
                      <span className="max-sm:sr-only">Create</span>
                    </span>
                  </th>
                  <th className="py-2.5 sm:py-3 px-1 sm:px-4 text-center">
                    <span className="inline-flex items-center gap-1.5">
                      <Pencil className="size-3.5 text-primary" aria-hidden />
                      <span className="max-sm:sr-only">Update</span>
                    </span>
                  </th>
                  <th className="py-2.5 sm:py-3 px-1 sm:px-4 text-center">
                    <span className="inline-flex items-center gap-1.5">
                      <Trash2 className="size-3.5 text-primary" aria-hidden />
                      <span className="max-sm:sr-only">Delete</span>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30 font-medium">
                {localPerms.map((perm) => {
                  const Icon = MODULE_ICONS[perm.resource] || SlidersHorizontal;
                  return (
                    <tr key={perm.resource} className="hover:bg-primary-soft transition-colors">
                      <td className="py-2 sm:py-2.5 px-2 sm:px-4 min-w-0">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <span className="grid size-6 sm:size-7 place-items-center rounded-lg bg-primary-soft text-primary border border-primary-border shrink-0">
                            <Icon className="size-3 sm:size-3.5" />
                          </span>
                          <span className="font-semibold text-foreground text-[11px] sm:text-sm truncate max-w-[110px] sm:max-w-none">{perm.label}</span>
                        </div>
                      </td>

                      {/* View Checkbox */}
                      <td className="py-2 sm:py-2.5 px-1 sm:px-4 text-center">
                        <button
                          type="button"
                          onClick={() => togglePerm(perm.resource, "canView")}
                          className={`inline-flex size-4.5 sm:size-5.5 items-center justify-center rounded border transition-colors cursor-pointer ${
                            perm.canView
                              ? "border-primary bg-primary text-primary-foreground shadow-sm "
                              : "border-border/70 bg-background/40 text-transparent hover:border-primary/50"
                          }`}
                        >
                          <Check className="size-2.5 sm:size-3 stroke-[3]" />
                        </button>
                      </td>

                      {/* Create Checkbox */}
                      <td className="py-2 sm:py-2.5 px-1 sm:px-4 text-center">
                        <button
                          type="button"
                          onClick={() => togglePerm(perm.resource, "canCreate")}
                          className={`inline-flex size-4.5 sm:size-5.5 items-center justify-center rounded border transition-colors cursor-pointer ${
                            perm.canCreate
                              ? "border-primary bg-primary text-primary-foreground shadow-sm "
                              : "border-border/70 bg-background/40 text-transparent hover:border-primary/50"
                          }`}
                        >
                          <Check className="size-2.5 sm:size-3 stroke-[3]" />
                        </button>
                      </td>

                      {/* Update Checkbox */}
                      <td className="py-2 sm:py-2.5 px-1 sm:px-4 text-center">
                        <button
                          type="button"
                          onClick={() => togglePerm(perm.resource, "canUpdate")}
                          className={`inline-flex size-4.5 sm:size-5.5 items-center justify-center rounded border transition-colors cursor-pointer ${
                            perm.canUpdate
                              ? "border-primary bg-primary text-primary-foreground shadow-sm "
                              : "border-border/70 bg-background/40 text-transparent hover:border-primary/50"
                          }`}
                        >
                          <Check className="size-2.5 sm:size-3 stroke-[3]" />
                        </button>
                      </td>

                      {/* Delete Checkbox */}
                      <td className="py-2 sm:py-2.5 px-1 sm:px-4 text-center">
                        <button
                          type="button"
                          onClick={() => togglePerm(perm.resource, "canDelete")}
                          className={`inline-flex size-4.5 sm:size-5.5 items-center justify-center rounded border transition-colors cursor-pointer ${
                            perm.canDelete
                              ? "border-primary bg-primary text-primary-foreground shadow-sm "
                              : "border-border/70 bg-background/40 text-transparent hover:border-primary/50"
                          }`}
                        >
                          <Check className="size-2.5 sm:size-3 stroke-[3]" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
