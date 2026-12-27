"use client";

import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, BookOpen, FilePen, ListChecks, Briefcase, Check, CreditCard, Crown, FileText, GraduationCap, LayoutDashboard, Lock, Megaphone, PenLine, RotateCcw, Settings as SettingsIcon, Shield, SlidersHorizontal, UserRound, Users, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Panel, SideChoice, WithSide } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TableSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

export type RoleType = "super_admin" | "admin" | "manager" | "user";

export type ModulePermission = {
  resource: string;
  label: string;
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
};

const ROLES: { id: RoleType; label: string; description: string; icon: LucideIcon }[] = [
  { id: "super_admin", label: "Super admin", description: "Everything, other admins too", icon: Crown },
  { id: "admin", label: "Admin", description: "Runs the site", icon: Shield },
  { id: "manager", label: "Manager", description: "Posts for a community", icon: PenLine },
  { id: "user", label: "Member", description: "Everyone else", icon: UserRound },
];

const MODULE_ICONS: Record<string, LucideIcon> = {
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
  writing: FilePen,
  "writing-questions": ListChecks,
};

export function RoleManagementAdmin() {
  const qc = useQueryClient();
  const [selectedRole, setSelectedRole] = useState<RoleType>("manager");
  const [localPerms, setLocalPerms] = useState<ModulePermission[]>([]);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);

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
      toast.success("Saved");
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
      toast.success("Back to the first settings");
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

  const role = ROLES.find((r) => r.id === selectedRole)!;
  const RIGHTS = [["canView", "See"], ["canCreate", "Add"], ["canUpdate", "Change"], ["canDelete", "Delete"]] as const;
  return (
    <WithSide top label="Roles" side={ROLES.map((r) => <SideChoice key={r.id} on={r.id === selectedRole} icon={r.icon} label={r.label} note={r.description} onClick={() => setSelectedRole(r.id)} />)}>
      <Panel
        icon={role.icon}
        title={`What ${/^[aeiou]/i.test(role.label) ? "an" : "a"} ${role.label.toLowerCase()} can do`}
        note="Tick what this role may do in each part of the dashboard."
        action={<div className="flex gap-2.5"><Button variant="outline" disabled={saving} onClick={() => setAsking(true)}><RotateCcw className="size-4" /> Reset</Button><Button disabled={saving || !isDirty} onClick={() => void handleSave()}>{saving ? "Saving\u2026" : "Save"}</Button></div>}
      >
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[30rem] text-left">
            <thead>
              <tr className="border-b border-border text-[13px] text-muted-foreground">
                <th scope="col" className="px-5 pb-2.5 font-medium sm:px-6">Part</th>
                {RIGHTS.map(([k, label]) => <th key={k} scope="col" className="w-24 pb-2.5 text-center font-medium">{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {localPerms.map((perm) => {
                const Icon = MODULE_ICONS[perm.resource] || SlidersHorizontal;
                return (
                  <tr key={perm.resource} className="border-b border-border last:border-0 hover:bg-canvas">
                    <th scope="row" className="px-5 py-2.5 font-normal sm:px-6"><span className="flex items-center gap-3 text-sm font-medium"><Icon aria-hidden className="size-4.5 shrink-0 text-primary" /> {perm.label}</span></th>
                    {RIGHTS.map(([k, label]) => (
                      <td key={k} className="py-1 text-center">
                        <button type="button" role="checkbox" aria-checked={perm[k]} aria-label={`${label}: ${perm.label}`} onClick={() => togglePerm(perm.resource, k)} className="mx-auto grid size-10 cursor-pointer place-items-center rounded-lg hover:bg-muted">
                          <span className={cn("grid size-6 place-items-center rounded-md border-2", perm[k] ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card")}>{perm[k] && <Check className="size-4" strokeWidth={3} />}</span>
                        </button>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
      <ConfirmDialog open={asking} danger={false} title={`Reset ${role.label.toLowerCase()}?`} body="This role goes back to what it could do at the start. Your ticks here are lost." confirmLabel="Reset" onCancel={() => setAsking(false)} onConfirm={async () => { await handleReset(); setAsking(false); }} />
    </WithSide>
  );
}
