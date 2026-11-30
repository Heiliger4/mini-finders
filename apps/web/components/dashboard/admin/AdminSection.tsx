"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SubscribersSection } from "./SubscribersSection";
import { Pie, PieChart, ResponsiveContainer, Tooltip, Cell } from "recharts";
import {
  Bot,
  Bookmark,
  Briefcase,
  Crown,
  GraduationCap,
  History,
  ImageIcon,
  Search,
  Sparkles,
  Sprout,
  Star,
  Zap,
  Eye,
  Globe,
  Award,
  Trash2,
  Pencil,
  Plus,
  X,
  Check,
  Flame,
  Rocket,
  Gem,
  ShieldCheck,
  Layers,
  Trophy,
  KeyRound,
} from "lucide-react";
import { FREE_PLAN, PLANS } from "@finders/shared";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/cn";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import { getAvatarUrl } from "@/lib/url";
import dynamic from "next/dynamic";
import { SectionLoading } from "../shell/SectionLoading";

// Each admin view is fetched when its tab is opened.
const ScrapeDashboard = dynamic(() => import("../scrape/ScrapeDashboard").then((mod) => mod.ScrapeDashboard), { ssr: false, loading: SectionLoading });
const AdsSection = dynamic(() => import("./AdsSection").then((mod) => mod.AdsSection), { ssr: false, loading: SectionLoading });
const AuthStudio = dynamic(() => import("./AuthStudio").then((mod) => mod.AuthStudio), { ssr: false, loading: SectionLoading });
const SystemSettingsAdmin = dynamic(() => import("./SystemSettingsAdmin").then((mod) => mod.SystemSettingsAdmin), { ssr: false, loading: SectionLoading });
const TrafficSection = dynamic(() => import("./TrafficSection").then((mod) => mod.TrafficSection), { ssr: false, loading: SectionLoading });


const COLORS = [
  "hsl(217,91%,50%)",
  "hsl(152,69%,40%)",
  "hsl(38,92%,50%)",
  "hsl(0,72%,51%)",
  "hsl(220,10%,46%)",
  "hsl(280,60%,55%)",
  "hsl(200,70%,50%)",
];

export type AdminView = "users" | "auth" | "scholarships" | "plans" | "ads" | "traffic" | "system-settings" | "subscribers";

export function AdminWorkspace({ view }: { view: AdminView }) {
  return (
    <>
      {view === "traffic" && <TrafficSection />}
      {view === "scholarships" && <ScrapeDashboard />}
      {view === "users" && <Users />}
      {view === "auth" && <AuthStudio />}
      {view === "plans" && <PlanFeatures />}
      {view === "ads" && <AdsSection />}
      {view === "system-settings" && <SystemSettingsAdmin />}
      {view === "subscribers" && <SubscribersSection />}
    </>
  );
}

function Users() {
  const { me } = useAuth();
  const isMeSuperAdmin = Boolean(me?.roles?.includes("super_admin"));
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["admin-users"],
    queryFn: () =>
      api<
        Array<{
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          email: string;
          roles: string[];
          status: "active" | "disabled";
          savedCount: number;
          plan: "free" | "basic" | "pro" | "premium" | null;
          planProvider: string | null;
        }>
      >("/admin/users"),
  });
  const [draftRole, setDraftRole] = useState<Record<string, string>>({});
  const [draftPlan, setDraftPlan] = useState<Record<string, string>>({});
  const [promote, setPromote] = useState<{ id: string; role: string } | null>(null);
  const [movePlan, setMovePlan] = useState<{ id: string; plan: string; name: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");

  async function handleDeleteUser(id: string) {
    setBusy(true);
    try {
      await api(`/admin/users/${id}`, { method: "DELETE" });
      toast.success("User deleted permanently");
      setDeleteTarget(null);
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete user");
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus(id: string, currentStatus: string) {
    const nextStatus = currentStatus === "disabled" ? "active" : "disabled";
    setBusy(true);
    try {
      await api(`/admin/users/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(`User account ${nextStatus === "disabled" ? "disabled" : "enabled"}`);
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update user status");
    } finally {
      setBusy(false);
    }
  }

  function currentRole(u: { roles: string[] }) {
    if (u.roles.includes("super_admin")) return "super_admin";
    if (u.roles.includes("admin")) return "admin";
    if (u.roles.includes("manager")) return "manager";
    return "user";
  }

  async function saveRole(id: string, role: string) {
    setBusy(true);
    try {
      await api(`/admin/users/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) });
      toast.success("Role updated");
      setDraftRole((d) => {
        const next = { ...d };
        delete next[id];
        return next;
      });
      setPromote(null);
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update role");
    } finally {
      setBusy(false);
    }
  }

  async function savePlan(id: string, plan: string) {
    setBusy(true);
    try {
      await api(`/admin/users/${id}/plan`, { method: "PATCH", body: JSON.stringify({ plan }) });
      toast.success(`Moved to ${plan}`);
      setDraftPlan((d) => {
        const next = { ...d };
        delete next[id];
        return next;
      });
      setMovePlan(null);
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update plan");
    } finally {
      setBusy(false);
    }
  }

  const needle = q.trim().toLowerCase();
  const people = (list.data ?? []).filter((u) => {
    if (!needle) return true;
    return [u.full_name, u.email].some((v) => v?.toLowerCase().includes(needle));
  });

  return (
    <div className="space-y-6">
      {/* Header & Search Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search users by name or email..."
            className="pl-10 h-11 rounded-xl border-border/60 bg-card/60 backdrop-blur-md focus:border-primary focus:ring-primary/20"
          />
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary backdrop-blur-md">
          <Crown className="size-4" />
          <span>Total Registered: <strong className="text-primary font-bold">{list.data?.length ?? 0}</strong></span>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Admins configure the product and hold root platform privileges. Everyone else displays Free, Basic, Pro, or Premium plans which can be granted instantly.
      </p>

      {list.isLoading ? (
        <TableSkeleton rows={8} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/60 backdrop-blur-md shadow-xl">
          <div className="overflow-x-auto pb-16 sm:pb-0 touch-pan-x no-scrollbar">
            <table className="w-full text-left text-xs sm:text-sm min-w-[480px] sm:min-w-[760px]">
              <thead className="border-b border-border/60 bg-muted/60 text-[9px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="sticky left-0 z-20 bg-muted/95 backdrop-blur-md px-2 py-2 sm:px-6 sm:py-4 border-r border-border/40 shadow-xs min-w-[110px] sm:min-w-0">User</th>
                  <th className="px-1.5 py-2 sm:px-6 sm:py-4">Email</th>
                  <th className="px-1.5 py-2 sm:px-6 sm:py-4">System Role</th>
                  <th className="px-1.5 py-2 sm:px-6 sm:py-4">Account Status</th>
                  <th className="px-1.5 py-2 sm:px-6 sm:py-4">Subscription Plan</th>
                  <th className="px-2 py-2 sm:px-6 sm:py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {people.map((u) => {
                  const selectedRole = draftRole[u.id] ?? currentRole(u);
                  const roleDirty = selectedRole !== currentRole(u);
                  const isTargetSuperAdmin = currentRole(u) === "super_admin";
                  const isAdminRow = currentRole(u) === "admin" || isTargetSuperAdmin;
                  const selectedPlan = draftPlan[u.id] ?? u.plan ?? "free";
                  const planDirty = !isAdminRow && selectedPlan !== (u.plan ?? "free");
                  const initial = (u.full_name ?? u.email ?? "U")[0].toUpperCase();

                  return (
                    <tr key={u.id} className="transition-colors hover:bg-primary/5 group">
                      <td className="sticky left-0 z-10 bg-card/95 backdrop-blur-md px-2 py-1.5 sm:px-6 sm:py-4 font-semibold text-foreground border-r border-border/40 shadow-xs min-w-[110px] sm:min-w-0">
                        <div className="flex items-center gap-1.5 sm:gap-3">
                          <div className="relative flex size-7 sm:size-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-cyan-500 text-white font-black text-[9px] sm:text-xs border border-emerald-500/30 shadow-md overflow-hidden">
                            {u.avatar_url ? (
                              <img
                                src={getAvatarUrl(u.avatar_url)!}
                                alt=""
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                                className="size-full object-cover"
                              />
                            ) : (
                              <span className="font-display font-black tracking-wider text-white drop-shadow-xs">{initial}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <p className="font-bold text-[11px] sm:text-sm text-foreground group-hover:text-primary transition-colors truncate max-w-[85px] sm:max-w-none">
                                {u.full_name || "Unnamed User"}
                              </p>
                              {isTargetSuperAdmin && (
                                <span className="inline-flex items-center gap-0.5 rounded-full border border-purple-500/40 bg-purple-500/10 px-1 py-0.1 text-[7px] sm:text-[9px] font-black text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/40 shrink-0">
                                  <Sparkles className="size-2 sm:size-2.5 fill-purple-500/30 text-purple-600 dark:text-purple-300" />
                                  Root
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] sm:text-[11px] text-muted-foreground block truncate max-w-[85px] sm:max-w-none">ID: {u.id.slice(0, 6)}…</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 sm:px-6 sm:py-4 text-[10px] sm:text-xs font-medium text-muted-foreground max-w-[110px] sm:max-w-none truncate">
                        {u.email}
                      </td>
                      <td className="px-1.5 py-1.5 sm:px-6 sm:py-4">
                        <Select
                          value={selectedRole}
                          disabled={isTargetSuperAdmin && !isMeSuperAdmin}
                          onChange={(e) => setDraftRole((d) => ({ ...d, [u.id]: e.target.value }))}
                          className="h-7 sm:h-8 w-26 sm:w-36 rounded-lg sm:rounded-xl text-[10px] sm:text-xs border-border/60 bg-background/50 px-1.5"
                        >
                          <option value="user">User</option>
                          <option value="manager">Manager</option>
                          <option value="admin">Admin</option>
                          <option value="super_admin" disabled={!isMeSuperAdmin}>Super Admin</option>
                        </Select>
                      </td>
                      <td className="px-1.5 py-1.5 sm:px-6 sm:py-4">
                        <div className="flex items-center gap-1">
                          {u.status === "disabled" ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-destructive/15 text-destructive border border-destructive/30 px-1.5 py-0.2 text-[9px] sm:text-xs font-bold shrink-0">
                              ● Disabled
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 px-1.5 py-0.2 text-[9px] sm:text-xs font-bold shrink-0">
                              ● Active
                            </span>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy || (isTargetSuperAdmin && !isMeSuperAdmin)}
                            title={isTargetSuperAdmin && !isMeSuperAdmin ? "Super Admin status can only be managed by Super Admins" : "Toggle account active status"}
                            className={`h-5.5 sm:h-6.5 px-1 sm:px-1.5 text-[9px] sm:text-[11px] font-bold rounded transition-all shrink-0 ${
                              u.status === "disabled"
                                ? "border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10"
                                : "border-destructive/40 text-destructive hover:bg-destructive/10"
                            }`}
                            onClick={() => void toggleStatus(u.id, u.status)}
                          >
                            {u.status === "disabled" ? "Enable" : "Disable"}
                          </Button>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 sm:px-6 sm:py-4">
                        {isTargetSuperAdmin ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/40 bg-purple-500/10 px-1.5 py-0.2 text-[9px] sm:text-xs font-black text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/40 shadow-xs shrink-0">
                            <Sparkles className="size-2 sm:size-2.5 fill-purple-500/30 text-purple-600 dark:text-purple-300" />
                            Super Admin
                          </span>
                        ) : isAdminRow ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.2 text-[9px] sm:text-xs font-bold text-primary border border-primary/20 shrink-0">
                            Root / Admin
                          </span>
                        ) : (
                          <div className="flex flex-col gap-0.5">
                            <Select
                              value={selectedPlan}
                              onChange={(e) => setDraftPlan((d) => ({ ...d, [u.id]: e.target.value }))}
                              className="h-7 sm:h-8 w-24 sm:w-32 rounded-lg sm:rounded-xl text-[10px] sm:text-xs border-border/60 bg-background/50 px-1.5"
                            >
                              <option value="free">Free</option>
                              <option value="basic">Basic</option>
                              <option value="pro">Pro</option>
                              <option value="premium">Premium</option>
                            </Select>
                            {u.planProvider === "admin" && (
                              <span className="text-[8px] sm:text-[10px] font-semibold text-primary">Granted by Admin</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-1.5 sm:px-6 sm:py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {roleDirty && (
                            <Button
                              size="sm"
                              disabled={busy || (isTargetSuperAdmin && !isMeSuperAdmin)}
                              className="h-6.5 sm:h-7.5 px-2 rounded-lg sm:rounded-xl text-[9px] sm:text-xs font-bold bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:scale-[1.02] animate-in fade-in zoom-in-95 duration-150"
                              onClick={() => {
                                if (selectedRole === "admin" || selectedRole === "super_admin") setPromote({ id: u.id, role: selectedRole });
                                else void saveRole(u.id, selectedRole);
                              }}
                            >
                              Save Role
                            </Button>
                          )}
                          {planDirty && !isAdminRow && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              className="h-6.5 sm:h-7.5 px-2 rounded-lg sm:rounded-xl text-[9px] sm:text-xs font-bold border-primary/40 text-primary hover:bg-primary/10 animate-in fade-in zoom-in-95 duration-150"
                              onClick={() =>
                                setMovePlan({ id: u.id, plan: selectedPlan, name: u.full_name || u.email })
                              }
                            >
                              Apply Plan
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy || (isTargetSuperAdmin && !isMeSuperAdmin)}
                            className="h-6.5 w-6.5 sm:h-7.5 sm:w-7.5 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg sm:rounded-xl transition-colors cursor-pointer disabled:opacity-20 shrink-0"
                            title={isTargetSuperAdmin && !isMeSuperAdmin ? "Super Admin accounts can only be deleted by Super Admins" : "Delete user permanently"}
                            onClick={() => setDeleteTarget({ id: u.id, name: u.full_name || u.email })}
                          >
                            <Trash2 className="size-3 sm:size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete user "${deleteTarget.name}"?` : "Delete user?"}
        body="This will permanently delete the user account, profile, sessions, and all associated data. This action cannot be undone."
        confirmLabel="Delete User"
        danger
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await handleDeleteUser(deleteTarget.id);
        }}
      />
      <ConfirmDialog
        open={Boolean(promote)}
        title="Promote to admin?"
        body="Admins get full privileges and no subscription plan. Their current plan, if any, is removed."
        confirmLabel="Promote"
        busy={busy}
        onCancel={() => setPromote(null)}
        onConfirm={async () => {
          if (promote) await saveRole(promote.id, promote.role);
        }}
      />
      <ConfirmDialog
        open={Boolean(movePlan)}
        title={movePlan ? `Move to ${movePlan.plan}?` : "Change plan"}
        body={
          movePlan
            ? `${movePlan.name} will get ${movePlan.plan} entitlements immediately, without checkout.`
            : "This updates their workspace limits."
        }
        confirmLabel="Apply plan"
        busy={busy}
        onCancel={() => setMovePlan(null)}
        onConfirm={async () => {
          if (movePlan) await savePlan(movePlan.id, movePlan.plan);
        }}
      />
    </div>
  );
}

type PlanRow = {
  id: string;
  name?: string;
  tagline?: string;
  usd?: number;
  etb?: number;
  polarProductId?: string | null;
  popular?: boolean;
  chat: boolean;
  chatPerDay: number;
  chatHistoryLimit: number;
  saves: boolean;
  saveLimit: number;
  applications: boolean;
  trackerLimit: number;
  professors: boolean;
  professorLimit: number;
  aiArticles: boolean;
  aiImages: boolean;
  resumeChat: boolean;
  ownApiChat: boolean;
};

const PLAN_CARDS = [
  { id: "free", name: FREE_PLAN.name, usd: FREE_PLAN.usd, Icon: Sprout, bar: "bg-primary/30", chip: "bg-primary/10 text-primary border border-primary/20" },
  { id: "basic", name: PLANS[0].name, usd: PLANS[0].usd, Icon: Star, bar: "bg-primary/60", chip: "bg-primary/15 text-primary border border-primary/25" },
  { id: "pro", name: PLANS[1].name, usd: PLANS[1].usd, Icon: Zap, bar: "bg-primary/80", chip: "bg-primary/20 text-primary border border-primary/30" },
  { id: "premium", name: PLANS[2].name, usd: PLANS[2].usd, Icon: Crown, bar: "bg-primary shadow-sm shadow-primary/30", chip: "bg-primary text-primary-foreground font-bold" },
] as const;

const CUSTOM_ICONS = [Flame, Rocket, Gem, Trophy, ShieldCheck, Layers];

function getPlanIcon(id: string) {
  if (id === "free") return Sprout;
  if (id === "basic") return Star;
  if (id === "pro") return Zap;
  if (id === "premium") return Crown;

  let hash = 0;
  for (let i = 0; i < id.length; i++) hash += id.charCodeAt(i);
  return CUSTOM_ICONS[hash % CUSTOM_ICONS.length];
}

const FEATURE_ROWS: Array<{
  key: keyof PlanRow;
  label: string;
  hint?: string;
  limitKey?: keyof PlanRow;
  Icon: typeof Bot;
  tone: string;
}> = [
  { key: "chat", label: "AI advisor", hint: "chats per day", limitKey: "chatPerDay", Icon: Bot, tone: "bg-primary/10 text-primary border border-primary/20" },
  { key: "chat", label: "Chat history limit", hint: "max saved chat threads", limitKey: "chatHistoryLimit", Icon: History, tone: "bg-primary/10 text-primary border border-primary/20" },
  { key: "saves", label: "Saved scholarships", hint: "saved listings", limitKey: "saveLimit", Icon: Bookmark, tone: "bg-primary/10 text-primary border border-primary/20" },
  { key: "applications", label: "Application tracker", hint: "tracked apps", limitKey: "trackerLimit", Icon: Briefcase, tone: "bg-primary/10 text-primary border border-primary/20" },
  { key: "professors", label: "Professor tracker", hint: "CRM contacts", limitKey: "professorLimit", Icon: GraduationCap, tone: "bg-primary/10 text-primary border border-primary/20" },
  { key: "aiArticles", label: "AI articles", Icon: Sparkles, tone: "bg-primary/10 text-primary border border-primary/20" },
  { key: "aiImages", label: "AI images", Icon: ImageIcon, tone: "bg-primary/10 text-primary border border-primary/20" },
  { key: "resumeChat", label: "Resume chat", Icon: Bot, tone: "bg-primary/10 text-primary border border-primary/20" },
  { key: "ownApiChat", label: "Own OpenRouter key", hint: "user pays for their own chat key", Icon: KeyRound, tone: "bg-primary/10 text-primary border border-primary/20" },
];

function PlanFeatures() {
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["admin-plans"],
    queryFn: () => api<PlanRow[]>("/admin/plans"),
  });
  const [draft, setDraft] = useState<Record<string, PlanRow>>({});
  const [focus, setFocus] = useState("free");
  const [busy, setBusy] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlanRow | null>(null);
  const [modalDraft, setModalDraft] = useState<Partial<PlanRow>>({});
  const [isAddingPlan, setIsAddingPlan] = useState(false);
  const [newPlanDraft, setNewPlanDraft] = useState<{
    id: string;
    name: string;
    tagline: string;
    usd: number;
    etb: number;
    polarProductId: string;
    popular: boolean;
  }>({
    id: "",
    name: "",
    tagline: "",
    usd: 0,
    etb: 0,
    polarProductId: "",
    popular: false,
  });

  const rows = useMemo(() => {
    const fetched = list.data ?? [];
    if (!fetched.length) {
      return PLAN_CARDS.map((card) => draft[card.id] ?? {
        id: card.id,
        name: card.name,
        usd: card.usd,
        etb: 0,
        popular: card.id === "pro",
        chat: true,
        chatPerDay: 15,
        chatHistoryLimit: 4,
        saves: true,
        saveLimit: 8,
        applications: true,
        trackerLimit: 5,
        professors: true,
        professorLimit: 8,
        aiArticles: false,
        aiImages: false,
        resumeChat: false,
        ownApiChat: false,
      });
    }
    return fetched.map((row) => draft[row.id] ?? row);
  }, [list.data, draft]);

  const popularPlanId = rows.find((r) => r.popular)?.id ?? "pro";

  function patch(id: string, next: Partial<PlanRow>) {
    const current = rows.find((r) => r.id === id);
    if (!current) return;
    setDraft((d) => ({ ...d, [id]: { ...current, ...next } }));
  }

  async function save(ids: string[]) {
    setBusy(true);
    try {
      await Promise.all(
        ids.map((id) => {
          const payload = rows.find((r) => r.id === id);
          if (!payload) return Promise.resolve();
          return api(`/admin/plans/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
        }),
      );
      toast.success(ids.length === 1 ? `${ids[0]} settings saved` : "Plan settings saved");
      setDraft((d) => {
        const next = { ...d };
        for (const id of ids) delete next[id];
        return next;
      });
      await qc.invalidateQueries({ queryKey: ["admin-plans"] });
      await qc.invalidateQueries({ queryKey: ["public-plans"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save plans");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveModal() {
    if (!editingPlan) return;
    setBusy(true);
    try {
      await api(`/admin/plans/${editingPlan.id}`, {
        method: "PATCH",
        body: JSON.stringify(modalDraft),
      });
      toast.success(`${modalDraft.name || editingPlan.id} saved`);
      setEditingPlan(null);
      await qc.invalidateQueries({ queryKey: ["admin-plans"] });
      await qc.invalidateQueries({ queryKey: ["public-plans"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save plan");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreatePlan() {
    const slug = newPlanDraft.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!slug) {
      toast.error("Valid plan slug ID is required (e.g. starter, propagation)");
      return;
    }
    if (!newPlanDraft.name.trim()) {
      toast.error("Plan name is required");
      return;
    }
    setBusy(true);
    try {
      await api("/admin/plans", {
        method: "POST",
        body: JSON.stringify({ ...newPlanDraft, id: slug }),
      });
      toast.success(`Plan "${newPlanDraft.name}" created successfully`);
      setIsAddingPlan(false);
      setNewPlanDraft({ id: "", name: "", tagline: "", usd: 0, etb: 0, polarProductId: "", popular: false });
      await qc.invalidateQueries({ queryKey: ["admin-plans"] });
      await qc.invalidateQueries({ queryKey: ["public-plans"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create plan");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeletePlan(id: string, name: string) {
    if (["free", "basic", "pro", "premium"].includes(id)) {
      toast.error("Default plans cannot be deleted.");
      return;
    }
    setBusy(true);
    try {
      await api(`/admin/plans/${id}`, { method: "DELETE" });
      toast.success(`Plan "${name}" deleted`);
      await qc.invalidateQueries({ queryKey: ["admin-plans"] });
      await qc.invalidateQueries({ queryKey: ["public-plans"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete plan");
    } finally {
      setBusy(false);
    }
  }

  const dirtyIds = Object.keys(draft);

  if (list.isLoading) {
    return <TableSkeleton rows={10} />;
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-2">
            <Crown className="size-3.5" />
            <span>SUBSCRIPTION & TIER CONFIGURATION</span>
          </div>
          <h3 className="text-xl font-bold text-foreground">Plan pricing & feature matrix</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure prices (USD & ETB), Polar checkout product IDs, feature toggles, and usage caps per subscription tier.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Button
            size="sm"
            onClick={() => {
              setNewPlanDraft({ id: "", name: "", tagline: "", usd: 29, etb: 3500, polarProductId: "", popular: false });
              setIsAddingPlan(true);
            }}
            className="h-10 rounded-xl px-4 text-xs font-bold bg-primary/15 text-primary hover:bg-primary/25 border border-primary/30 transition-all shadow-sm gap-1.5 cursor-pointer"
          >
            <Plus className="size-4" /> Add Plan
          </Button>

          {dirtyIds.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDraft({})}
              disabled={busy}
              className="h-10 rounded-xl border-border/60 text-xs font-semibold text-muted-foreground hover:border-primary/40 hover:text-foreground"
            >
              Discard Changes
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => void save(dirtyIds)}
            disabled={busy || !dirtyIds.length}
            className={`h-10 rounded-xl px-6 text-xs font-bold transition-all shadow-lg active:scale-95 ${
              dirtyIds.length
                ? "bg-primary text-primary-foreground shadow-primary/25 hover:scale-[1.02]"
                : "opacity-40"
            }`}
          >
            {busy ? "Saving…" : dirtyIds.length ? `Save ${dirtyIds.length} plan${dirtyIds.length === 1 ? "" : "s"}` : "Saved"}
          </Button>
        </div>
      </div>

      {/* 1. Plan Cards Grid */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-4 pt-2">
        {rows.map((row) => {
          const cardMeta = PLAN_CARDS.find((c) => c.id === row.id) ?? {
            id: row.id,
            name: row.name || row.id,
            usd: row.usd ?? 0,
            Icon: getPlanIcon(row.id),
            bar: "bg-primary/60",
            chip: "bg-primary/15 text-primary border border-primary/25",
          };
          const Icon = getPlanIcon(row.id);
          const isPopular = row.id === popularPlanId;
          const isDefaultPlan = ["free", "basic", "pro", "premium"].includes(row.id);

          return (
            <div
              key={row.id}
              className={cn(
                "min-w-0 rounded-3xl border p-5 shadow-xl backdrop-blur-md flex flex-col justify-between relative group transition-all",
                isPopular
                  ? "border-primary bg-gradient-to-b from-primary/15 via-card to-card ring-1 ring-primary/50 shadow-2xl shadow-primary/20"
                  : "border-border/70 bg-card/80 hover:border-primary/40",
              )}
            >
              {isPopular && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-primary/40 bg-primary px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-primary-foreground shadow-md">
                  MOST POPULAR
                </span>
              )}

              <div>
                {/* Header Row */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className={cn("grid size-9 shrink-0 place-items-center rounded-xl font-bold shadow-xs", cardMeta.chip)}>
                    <Icon className="size-4" />
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      title="Edit Plan Details"
                      onClick={() => {
                        setEditingPlan(row);
                        setModalDraft({ ...row });
                      }}
                      className="grid size-8 place-items-center rounded-xl bg-muted/80 hover:bg-primary/20 text-muted-foreground hover:text-primary border border-border/50 transition-colors cursor-pointer"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    {!isDefaultPlan ? (
                      <button
                        type="button"
                        title="Delete Custom Plan"
                        onClick={() => void handleDeletePlan(row.id, row.name || row.id)}
                        className="grid size-8 place-items-center rounded-xl bg-muted/80 hover:bg-destructive/20 text-muted-foreground hover:text-destructive border border-border/50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    ) : (
                      row.id !== "free" && (
                        <button
                          type="button"
                          title="Reset Plan Settings"
                          onClick={async () => {
                            patch(row.id, {
                              usd: cardMeta.usd,
                              etb: 0,
                              polarProductId: null,
                              tagline: undefined,
                              popular: row.id === "pro",
                            });
                            await save([row.id]);
                          }}
                          className="grid size-8 place-items-center rounded-xl bg-muted/80 hover:bg-destructive/20 text-muted-foreground hover:text-destructive border border-border/50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )
                    )}
                  </div>
                </div>

                <h4 className="mt-3 truncate font-bold text-base text-foreground leading-tight" title={row.name || cardMeta.name}>
                  {row.name || cardMeta.name}
                </h4>

                <div className="h-px w-full bg-border/50 my-3.5" />

                {/* Pricing & Gateway Info */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">USD Price:</span>
                    <span className="font-extrabold text-foreground font-display text-sm">${row.usd ?? cardMeta.usd}/mo</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Chapa ETB:</span>
                    <span className="font-extrabold text-foreground">{(row.etb ?? 0).toLocaleString()} ETB</span>
                  </div>
                  {row.id !== "free" && (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-muted-foreground shrink-0">Polar ID:</span>
                      <span className="font-mono text-[10px] text-primary/80 truncate max-w-[130px]" title={row.polarProductId ?? "Unset"}>
                        {row.polarProductId || "Unset"}
                      </span>
                    </div>
                  )}
                </div>

                <p className="mt-3 text-xs italic text-muted-foreground leading-relaxed">
                  "{row.tagline || (row.id === "free" ? FREE_PLAN.tagline : PLANS.find((p) => p.id === row.id)?.tagline || "Custom plan tier")}"
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Original Feature Entitlements & Usage Caps Matrix Table */}
      <div className="overflow-hidden rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-border/60 bg-muted/60">
                <th className="sticky left-0 z-20 w-[240px] px-6 py-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground bg-muted/90 backdrop-blur-md">
                  Feature / Capability
                </th>
                {rows.map((row) => {
                  const cardMeta = PLAN_CARDS.find((c) => c.id === row.id) ?? {
                    id: row.id,
                    name: row.name || row.id,
                    usd: row.usd ?? 0,
                    Icon: getPlanIcon(row.id),
                    bar: "bg-primary/60",
                    chip: "bg-primary/15 text-primary border border-primary/25",
                  };
                  const Icon = getPlanIcon(row.id);
                  const selected = focus === row.id;
                  const dirty = Boolean(draft[row.id]);
                  return (
                    <th key={row.id} className="p-0 text-center border-l border-border/40">
                      <button
                        type="button"
                        onClick={() => setFocus(row.id)}
                        className={cn(
                          "flex w-full flex-col items-center gap-2 px-4 py-4 transition-colors cursor-pointer",
                          selected ? "bg-primary/10" : "hover:bg-primary/5",
                        )}
                      >
                        <span className={cn("h-1 w-full rounded-full", cardMeta.bar)} />
                        <div className="flex items-center gap-2.5">
                          <div className={cn("grid size-8 place-items-center rounded-xl font-bold", cardMeta.chip)}>
                            <Icon className="size-4" />
                          </div>
                          <div className="text-left">
                            <span className="block text-sm font-bold leading-tight text-foreground">{row.name || cardMeta.name}</span>
                            <span className="block text-xs text-muted-foreground font-medium">
                              {(row.usd ?? cardMeta.usd) === 0 ? "$0" : `$${row.usd ?? cardMeta.usd}/mo`}
                              {dirty ? " · edited" : ""}
                            </span>
                          </div>
                        </div>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {FEATURE_ROWS.map((feature, index) => {
                const Icon = feature.Icon;
                const stripe = index % 2 === 1;
                return (
                  <tr key={feature.limitKey || feature.key} className="transition-colors hover:bg-primary/5">
                    <td
                      className={cn(
                        "sticky left-0 z-10 px-6 py-4 backdrop-blur-md border-r border-border/40",
                        stripe ? "bg-background/70" : "bg-card/70",
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", feature.tone)}>
                          <Icon className="size-4" />
                        </span>
                        <div>
                          <p className="font-bold text-foreground">{feature.label}</p>
                          {feature.hint && <p className="text-[11px] text-muted-foreground">{feature.hint}</p>}
                        </div>
                      </div>
                    </td>
                    {rows.map((row) => {
                      const enabled = Boolean(row[feature.key]);
                      const limit = feature.limitKey ? Number(row[feature.limitKey]) : null;
                      const unlimited = typeof limit === "number" && limit >= 10_000;
                      const selected = focus === row.id;
                      return (
                        <td
                          key={`${row.id}-${feature.key}`}
                          className={cn(
                            "px-6 py-5 align-middle border-l border-border/40 text-center min-w-[200px]",
                            selected ? "bg-primary/5" : stripe ? "bg-background/20" : "",
                          )}
                        >
                          <div className="flex flex-col items-center justify-center gap-3 py-1">
                            {/* Switch & Status Pill */}
                            <button
                              type="button"
                              role="switch"
                              aria-checked={enabled}
                              onClick={() => patch(row.id, { [feature.key]: !enabled } as Partial<PlanRow>)}
                              className="group inline-flex items-center gap-2.5 cursor-pointer select-none"
                            >
                              <div
                                className={cn(
                                  "relative h-6 w-11 shrink-0 rounded-full transition-all duration-300 ease-in-out p-0.5",
                                  enabled ? "bg-primary shadow-md shadow-primary/30" : "bg-muted/90 border border-border/80",
                                )}
                              >
                                <div
                                  className={cn(
                                    "size-5 rounded-full bg-white shadow-md transition-transform duration-300 ease-in-out",
                                    enabled ? "translate-x-5" : "translate-x-0",
                                  )}
                                />
                              </div>
                              <span
                                className={cn(
                                  "inline-flex items-center justify-center rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider transition-all min-w-[38px]",
                                  enabled
                                    ? "bg-primary/15 text-primary border border-primary/30"
                                    : "bg-muted/80 text-muted-foreground border border-border/60",
                                )}
                              >
                                {enabled ? "On" : "Off"}
                              </span>
                            </button>

                            {/* Usage Limit Control */}
                            {feature.limitKey && enabled && (
                              <div className="flex flex-col items-center gap-1.5 w-full max-w-[140px]">
                                {unlimited ? (
                                  <div className="flex flex-col items-center gap-1">
                                    <span className="inline-flex items-center gap-1 rounded-xl bg-primary/15 px-3 py-1 text-xs font-extrabold text-primary border border-primary/30 shadow-xs">
                                      <Sparkles className="size-3 shrink-0" />
                                      Unlimited
                                    </span>
                                    <button
                                      type="button"
                                      className="text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors cursor-pointer underline underline-offset-2"
                                      onClick={() => patch(row.id, { [feature.limitKey!]: 100 } as Partial<PlanRow>)}
                                    >
                                      Set Cap
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex flex-col items-center gap-1">
                                    <Input
                                      type="number"
                                      min={0}
                                      className="h-8 w-20 px-2 text-center text-xs font-extrabold rounded-xl border-border/80 bg-background/80 focus:border-primary focus:ring-1 focus:ring-primary"
                                      value={limit ?? 0}
                                      onChange={(e) => patch(row.id, { [feature.limitKey!]: Number(e.target.value) } as Partial<PlanRow>)}
                                    />
                                    <button
                                      type="button"
                                      className="text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors cursor-pointer underline underline-offset-2"
                                      onClick={() => patch(row.id, { [feature.limitKey!]: 10_000 } as Partial<PlanRow>)}
                                    >
                                      Make Unlimited
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Plan Modal */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl border border-border/80 bg-card p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary font-bold">
                  <Pencil className="size-4" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">Edit Plan - {editingPlan.name || editingPlan.id}</h3>
                  <p className="text-xs text-muted-foreground">Update pricing, product IDs, and popular status</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="grid size-8 place-items-center rounded-xl bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Plan Name</label>
                <Input
                  value={modalDraft.name ?? editingPlan.name ?? ""}
                  onChange={(e) => setModalDraft((d) => ({ ...d, name: e.target.value }))}
                  placeholder="e.g. Basic"
                  className="rounded-xl h-10 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Plan Tagline</label>
                <Input
                  value={modalDraft.tagline ?? editingPlan.tagline ?? ""}
                  onChange={(e) => setModalDraft((d) => ({ ...d, tagline: e.target.value }))}
                  placeholder="Tagline subtitle"
                  className="rounded-xl h-10 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">USD Display Price ($/mo)</label>
                <Input
                  type="number"
                  min={0}
                  disabled={editingPlan.id === "free"}
                  value={modalDraft.usd ?? editingPlan.usd ?? 0}
                  onChange={(e) => setModalDraft((d) => ({ ...d, usd: Number(e.target.value) }))}
                  className="rounded-xl h-10 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Chapa ETB Price (ETB)</label>
                <Input
                  type="number"
                  min={0}
                  disabled={editingPlan.id === "free"}
                  value={modalDraft.etb ?? editingPlan.etb ?? 0}
                  onChange={(e) => setModalDraft((d) => ({ ...d, etb: Number(e.target.value) }))}
                  className="rounded-xl h-10 text-xs"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-semibold text-foreground">Polar Product ID</label>
                <Input
                  disabled={editingPlan.id === "free"}
                  value={modalDraft.polarProductId ?? editingPlan.polarProductId ?? ""}
                  onChange={(e) => setModalDraft((d) => ({ ...d, polarProductId: e.target.value }))}
                  placeholder="Polar UUID e.g. 52f9790f-..."
                  className="rounded-xl h-10 text-xs font-mono"
                />
              </div>

              <div className="sm:col-span-2 flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 p-4 mt-1">
                <div>
                  <p className="font-bold text-foreground text-xs">Most Popular Plan</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Highlight this plan across public pricing and admin UI with a badge and green glow.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(modalDraft.popular ?? editingPlan.popular ?? (editingPlan.id === popularPlanId))}
                  onClick={() => {
                    const currentPopular = Boolean(modalDraft.popular ?? editingPlan.popular ?? (editingPlan.id === popularPlanId));
                    setModalDraft((d) => ({ ...d, popular: !currentPopular }));
                  }}
                  className={cn(
                    "relative h-6 w-11 shrink-0 rounded-full transition-all duration-200 p-0.5 cursor-pointer",
                    (modalDraft.popular ?? editingPlan.popular ?? (editingPlan.id === popularPlanId))
                      ? "bg-primary shadow-md shadow-primary/30"
                      : "bg-muted/90 border border-border/80",
                  )}
                >
                  <div
                    className={cn(
                      "size-5 rounded-full bg-white shadow-md transition-transform duration-200",
                      (modalDraft.popular ?? editingPlan.popular ?? (editingPlan.id === popularPlanId)) ? "translate-x-5" : "translate-x-0",
                    )}
                  />
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border/60">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingPlan(null)}
                disabled={busy}
                className="rounded-xl text-xs font-semibold h-10"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => void handleSaveModal()}
                disabled={busy}
                className="rounded-xl px-6 text-xs font-bold h-10"
              >
                {busy ? "Saving..." : "Save Plan Changes"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Plan Modal */}
      {isAddingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl border border-border/80 bg-card p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary font-bold">
                  <Plus className="size-4" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">Add New Subscription Plan</h3>
                  <p className="text-xs text-muted-foreground">Configure plan details and pricing to add a new tier</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingPlan(false)}
                className="grid size-8 place-items-center rounded-xl bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Plan Slug / Unique ID</label>
                <Input
                  value={newPlanDraft.id}
                  onChange={(e) => setNewPlanDraft((d) => ({ ...d, id: e.target.value }))}
                  placeholder="e.g. propagation"
                  className="rounded-xl h-10 text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Plan Display Name</label>
                <Input
                  value={newPlanDraft.name}
                  onChange={(e) => setNewPlanDraft((d) => ({ ...d, name: e.target.value }))}
                  placeholder="e.g. Propagation"
                  className="rounded-xl h-10 text-xs"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-semibold text-foreground">Plan Tagline</label>
                <Input
                  value={newPlanDraft.tagline}
                  onChange={(e) => setNewPlanDraft((d) => ({ ...d, tagline: e.target.value }))}
                  placeholder="e.g. For serious applicants looking for extra boost"
                  className="rounded-xl h-10 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">USD Display Price ($/mo)</label>
                <Input
                  type="number"
                  min={0}
                  value={newPlanDraft.usd}
                  onChange={(e) => setNewPlanDraft((d) => ({ ...d, usd: Number(e.target.value) }))}
                  className="rounded-xl h-10 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Chapa ETB Price (ETB)</label>
                <Input
                  type="number"
                  min={0}
                  value={newPlanDraft.etb}
                  onChange={(e) => setNewPlanDraft((d) => ({ ...d, etb: Number(e.target.value) }))}
                  className="rounded-xl h-10 text-xs"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-semibold text-foreground">Polar Product ID (Optional)</label>
                <Input
                  value={newPlanDraft.polarProductId}
                  onChange={(e) => setNewPlanDraft((d) => ({ ...d, polarProductId: e.target.value }))}
                  placeholder="Polar UUID e.g. 2f5ba6a7-..."
                  className="rounded-xl h-10 text-xs font-mono"
                />
              </div>

              <div className="sm:col-span-2 flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 p-4 mt-1">
                <div>
                  <p className="font-bold text-foreground text-xs">Mark as Most Popular Plan</p>
                  <p className="text-[11px] text-muted-foreground">Highlight this plan on public pricing with top badge and green glow.</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={newPlanDraft.popular}
                  onClick={() => setNewPlanDraft((d) => ({ ...d, popular: !d.popular }))}
                  className={cn(
                    "relative h-6 w-11 shrink-0 rounded-full transition-all p-0.5 cursor-pointer",
                    newPlanDraft.popular ? "bg-primary shadow-md shadow-primary/30" : "bg-muted/90 border border-border/80",
                  )}
                >
                  <div
                    className={cn(
                      "size-5 rounded-full bg-white shadow-md transition-transform",
                      newPlanDraft.popular ? "translate-x-5" : "translate-x-0",
                    )}
                  />
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border/60">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAddingPlan(false)}
                disabled={busy}
                className="rounded-xl text-xs font-semibold h-10"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => void handleCreatePlan()}
                disabled={busy}
                className="rounded-xl px-6 text-xs font-bold h-10"
              >
                {busy ? "Creating..." : "Create Plan"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

