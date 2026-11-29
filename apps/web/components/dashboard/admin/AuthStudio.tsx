"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Search,
  Users,
  KeyRound,
  UserCheck,
  QrCode,
  RotateCw,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Laptop,
  Copy,
  LogOut,
  Sparkles,
  Lock,
  Globe,
  Trash2,
  LayoutDashboard,
  ShieldAlert,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/cn";
import { StatRowSkeleton, TableSkeleton } from "@/components/ui/skeleton";

type AuthOverview = {
  users: number;
  verified: number;
  unverified: number;
  activeSessions: number;
  totalSessions: number;
  accounts: number;
  credentialAccounts: number;
  oauthAccounts: number;
  pendingVerifications: number;
  providers: Record<string, number>;
  people: Array<{
    id: string;
    name: string;
    email: string;
    image: string | null;
    emailVerified: boolean;
    givenName: string | null;
    familyName: string | null;
    locale: string | null;
    hostedDomain: string | null;
    createdAt: string;
    updatedAt: string;
    lastSeen: string | null;
    roles: string[];
    plan: "free" | "basic" | "pro" | "premium" | null;
    sessionCount: number;
    accountCount: number;
    providers: string[];
  }>;
  sessions: Array<{
    id: string;
    userId: string;
    email: string;
    name: string;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: string;
    expiresAt: string;
    updatedAt: string;
    active: boolean;
  }>;
  linkedAccounts: Array<{
    id: string;
    providerId: string;
    accountId: string;
    issuer: string;
    scope: string | null;
    email: string;
    name: string;
    userId: string;
    createdAt: string;
    updatedAt: string;
    hasPassword: boolean;
    tokenExpiresAt: string | null;
  }>;
  verifications: Array<{
    id: string;
    identifier: string;
    expiresAt: string;
    createdAt: string;
    updatedAt: string;
    active: boolean;
  }>;
};

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "people", label: "Users", icon: Users },
  { id: "sessions", label: "Sessions", icon: KeyRound },
  { id: "accounts", label: "Accounts", icon: UserCheck },
  { id: "codes", label: "Verifications", icon: QrCode },
] as const;

type PeopleFilter = "all" | "verified" | "unverified" | "staff";

function deviceLabel(ua: string | null) {
  if (!ua) return "n/a";
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("Chrome")
      ? "Chrome"
      : ua.includes("Firefox")
        ? "Firefox"
        : ua.includes("Safari")
          ? "Safari"
          : "Browser";
  const os = ua.includes("Android")
    ? "Android"
    : ua.includes("iPhone") || ua.includes("iPad")
      ? "iOS"
      : ua.includes("Mac")
        ? "macOS"
        : ua.includes("Windows")
          ? "Windows"
          : ua.includes("Linux")
            ? "Linux"
            : "Unknown";
  return `${browser} · ${os}`;
}

function when(value: string | null | undefined) {
  if (!value) return "n/a";
  return new Date(value).toLocaleString();
}

export function AuthStudio() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("overview");
  const [q, setQ] = useState("");
  const [peopleFilter, setPeopleFilter] = useState<PeopleFilter>("all");
  const [pendingRevoke, setPendingRevoke] = useState<string | null>(null);
  const [pendingUser, setPendingUser] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const overview = useQuery({
    queryKey: ["admin-auth"],
    queryFn: () => api<AuthOverview>("/admin/auth/overview"),
  });

  const data = overview.data;
  const needle = q.trim().toLowerCase();

  const people = useMemo(() => {
    return (data?.people ?? []).filter((u) => {
      if (peopleFilter === "verified" && !u.emailVerified) return false;
      if (peopleFilter === "unverified" && u.emailVerified) return false;
      if (peopleFilter === "staff" && !u.roles.some((r) => r === "admin" || r === "manager")) return false;
      if (!needle) return true;
      return (
        u.email.toLowerCase().includes(needle) ||
        u.name.toLowerCase().includes(needle) ||
        (u.hostedDomain ?? "").toLowerCase().includes(needle) ||
        u.id.toLowerCase().includes(needle)
      );
    });
  }, [data?.people, needle, peopleFilter]);

  const sessions = (data?.sessions ?? []).filter(
    (s) =>
      !needle ||
      s.email.toLowerCase().includes(needle) ||
      s.name.toLowerCase().includes(needle) ||
      (s.ipAddress ?? "").includes(needle) ||
      (s.userAgent ?? "").toLowerCase().includes(needle),
  );
  const accounts = (data?.linkedAccounts ?? []).filter(
    (a) =>
      !needle ||
      a.email.toLowerCase().includes(needle) ||
      a.providerId.toLowerCase().includes(needle) ||
      a.issuer.toLowerCase().includes(needle) ||
      a.accountId.toLowerCase().includes(needle),
  );
  const codes = (data?.verifications ?? []).filter((v) => !needle || v.identifier.toLowerCase().includes(needle));
  const expiredCodes = (data?.verifications ?? []).filter((v) => !v.active).length;

  async function refresh() {
    await qc.invalidateQueries({ queryKey: ["admin-auth"] });
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error("Could not copy");
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Navigation Pills */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-2">
            <ShieldCheck className="size-3.5" />
            <span>SECURITY & IDENTITY STUDIO</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Auth studio</h2>
          <p className="text-sm text-muted-foreground">
            Manage user sessions, identity providers, OAuth linkings, and verification tokens.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sub-tab pills */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border/60 bg-card/60 p-1.5 backdrop-blur-md shadow-sm">
            {TABS.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 active:scale-95",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]"
                      : "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                  )}
                >
                  <Icon className={cn("size-4", isActive ? "text-primary-foreground" : "text-primary/70")} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            disabled={overview.isFetching}
            className="h-10 rounded-xl border-border/60 text-xs font-semibold gap-2 transition-all hover:border-primary/40 hover:text-primary"
          >
            <RotateCw className={cn("size-3.5", overview.isFetching && "animate-spin text-primary")} />
            <span>{overview.isFetching ? "Refreshing…" : "Refresh"}</span>
          </Button>
        </div>
      </div>

      {/* Global Search Bar for child tabs */}
      {tab !== "overview" && (
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search email, name, IP, provider, or ID..."
            className="h-11 pl-10 rounded-xl border-border/60 bg-card/60 backdrop-blur-md focus:border-primary focus:ring-primary/20 text-sm"
          />
        </div>
      )}

      {overview.isLoading ? (
        <>
          <StatRowSkeleton />
          <TableSkeleton rows={8} />
        </>
      ) : tab === "overview" ? (
        <div className="space-y-6">
          {/* Top mini stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatMini
              icon={Users}
              label="Registered Users"
              value={data?.users}
              hint={`${data?.verified ?? 0} verified · ${data?.unverified ?? 0} pending`}
            />
            <StatMini
              icon={Laptop}
              label="Active Sessions"
              value={data?.activeSessions}
              hint={`${data?.totalSessions ?? 0} total sessions listed`}
            />
            <StatMini
              icon={Lock}
              label="Linked Accounts"
              value={data?.accounts}
              hint={`${data?.credentialAccounts ?? 0} Password · ${data?.oauthAccounts ?? 0} OAuth`}
            />
            <StatMini
              icon={QrCode}
              label="Pending Verifications"
              value={data?.pendingVerifications}
              hint="Active verification codes"
            />
          </div>

          {/* Details Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Identity Providers Breakdown */}
            <div className="rounded-3xl border border-border/60 bg-card/60 p-6 backdrop-blur-xl shadow-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-border/50 pb-3">
                <Globe className="size-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-widest text-primary">
                  Identity Providers Breakdown
                </h4>
              </div>
              <ul className="space-y-3 text-xs font-medium">
                {Object.entries(data?.providers ?? {}).length ? (
                  Object.entries(data?.providers ?? {}).map(([k, v]) => (
                    <li
                      key={k}
                      className="flex items-center justify-between rounded-xl border border-border/50 bg-background/40 px-4 py-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className="size-2 rounded-full bg-primary" />
                        <span className="capitalize font-bold text-foreground">{k}</span>
                      </div>
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary border border-primary/20">
                        {v} accounts
                      </span>
                    </li>
                  ))
                ) : (
                  <li className="text-muted-foreground text-center py-4">No linked identity providers found</li>
                )}
              </ul>
            </div>

            {/* Quick Actions Guide */}
            <div className="rounded-3xl border border-border/60 bg-card/60 p-6 backdrop-blur-xl shadow-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-border/50 pb-3">
                <Sparkles className="size-4 text-primary" />
                <h4 className="text-xs font-bold uppercase tracking-widest text-primary">
                  Auth Studio Guidance
                </h4>
              </div>
              <ul className="space-y-3 text-xs text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" />
                  <span>Inspect user profiles, email verification status, and session counts.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" />
                  <span>Revoke individual active device sessions or terminate all sessions for a compromised user.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" />
                  <span>Verify linked OAuth (Google) vs local Credential authentication methods.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" />
                  <span>Clear expired verification tokens and purge stale authentication state in one click.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      ) : tab === "people" ? (
        <div className="space-y-4">
          {/* People Filter Pills */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-border/60 bg-card/60 p-1.5 backdrop-blur-md shadow-sm w-fit">
            {(
              [
                ["all", "All"],
                ["verified", "Verified"],
                ["unverified", "Unverified"],
                ["staff", "Staff"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPeopleFilter(id)}
                className={cn(
                  "rounded-xl px-4 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95",
                  peopleFilter === id
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <StudioTable
            empty="No users match this filter"
            head={
              <>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Roles</th>
                <th className="px-6 py-4">Plan</th>
                <th className="px-6 py-4">Sessions</th>
                <th className="px-6 py-4">Last Seen</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </>
            }
          >
            {people.map((u) => (
              <tr key={u.id} className="transition-colors hover:bg-primary/5 group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 font-bold text-xs">
                      {(u.name || u.email)[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-foreground group-hover:text-primary transition-colors">
                        {u.name || "n/a"}
                      </p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                      <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                        {u.providers.join(", ") || "no provider"}
                        {u.locale ? ` · ${u.locale}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      u.emailVerified
                        ? "bg-primary/15 text-primary border border-primary/30"
                        : "bg-muted text-muted-foreground border border-border/50"
                    }`}
                  >
                    {u.emailVerified ? (
                      <>
                        <CheckCircle2 className="size-3" /> Verified
                      </>
                    ) : (
                      <>
                        <Clock className="size-3" /> Unverified
                      </>
                    )}
                  </span>
                </td>
                <td className="px-6 py-4 text-xs capitalize font-semibold text-foreground">
                  {u.roles.join(", ") || "user"}
                </td>
                <td className="px-6 py-4 text-xs font-medium capitalize">
                  <span className="rounded-full bg-secondary/50 px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
                    {u.plan ?? "free"}
                  </span>
                </td>
                <td className="px-6 py-4 text-xs font-medium text-muted-foreground">
                  {u.sessionCount} session{u.sessionCount === 1 ? "" : "s"} · {u.accountCount} account{u.accountCount === 1 ? "" : "s"}
                </td>
                <td className="px-6 py-4 text-xs text-muted-foreground">
                  {when(u.lastSeen)}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 rounded-xl text-xs font-semibold border-border/60 hover:border-primary/40 hover:text-primary"
                      onClick={async () => {
                        await api(`/admin/auth/users/${u.id}/verify`, {
                          method: "PATCH",
                          body: JSON.stringify({ verified: !u.emailVerified }),
                        });
                        toast.success(u.emailVerified ? "Marked unverified" : "Marked verified");
                        await refresh();
                      }}
                    >
                      {u.emailVerified ? "Unverify" : "Verify"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-xl text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => void copy(u.id, "User ID")}
                    >
                      <Copy className="size-3.5 mr-1" /> Copy ID
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-xl text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setPendingUser(u.id)}
                    >
                      <LogOut className="size-3.5 mr-1" /> End Sessions
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </StudioTable>
        </div>
      ) : tab === "sessions" ? (
        <StudioTable
          empty="No active sessions listed"
          head={
            <>
              <th className="px-6 py-4">User</th>
              <th className="px-6 py-4">IP Address</th>
              <th className="px-6 py-4">Device / Client</th>
              <th className="px-6 py-4">Status & Expiry</th>
              <th className="px-6 py-4">Created At</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </>
          }
        >
          {sessions.map((s) => (
            <tr key={s.id} className="transition-colors hover:bg-primary/5 group">
              <td className="px-6 py-4 font-semibold text-foreground">
                <p className="font-bold group-hover:text-primary transition-colors">{s.name}</p>
                <p className="text-xs text-muted-foreground">{s.email}</p>
              </td>
              <td className="px-6 py-4 text-xs font-mono text-muted-foreground">
                {s.ipAddress ?? "n/a"}
              </td>
              <td className="max-w-[240px] px-6 py-4 text-xs">
                <p className="font-semibold text-foreground">{deviceLabel(s.userAgent)}</p>
                <p className="truncate text-[11px] text-muted-foreground">{s.userAgent ?? "n/a"}</p>
              </td>
              <td className="px-6 py-4 text-xs font-medium">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    s.active
                      ? "bg-primary/15 text-primary border border-primary/30"
                      : "bg-muted text-muted-foreground border border-border/50"
                  }`}
                >
                  {s.active ? "Active" : "Expired"} · {when(s.expiresAt)}
                </span>
              </td>
              <td className="px-6 py-4 text-xs text-muted-foreground">
                {when(s.createdAt)}
              </td>
              <td className="px-6 py-4 text-right">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-xl text-xs font-semibold border-destructive/30 text-destructive hover:bg-destructive/10"
                  onClick={() => setPendingRevoke(s.id)}
                >
                  <Trash2 className="size-3.5 mr-1" /> Revoke
                </Button>
              </td>
            </tr>
          ))}
        </StudioTable>
      ) : tab === "accounts" ? (
        <StudioTable
          empty="No linked accounts found"
          head={
            <>
              <th className="px-6 py-4">User</th>
              <th className="px-6 py-4">Provider</th>
              <th className="px-6 py-4">Issuer</th>
              <th className="px-6 py-4">Account ID</th>
              <th className="px-6 py-4">Password</th>
              <th className="px-6 py-4">Token Expiry</th>
            </>
          }
        >
          {accounts.map((a) => (
            <tr key={a.id} className="transition-colors hover:bg-primary/5 group">
              <td className="px-6 py-4 font-semibold text-foreground">
                <p className="font-bold group-hover:text-primary transition-colors">{a.name}</p>
                <p className="text-xs text-muted-foreground">{a.email}</p>
              </td>
              <td className="px-6 py-4 text-xs font-bold capitalize">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary border border-primary/20">
                  {a.providerId}
                </span>
              </td>
              <td className="max-w-[180px] truncate px-6 py-4 text-xs text-muted-foreground">
                {a.issuer || "n/a"}
              </td>
              <td className="max-w-[180px] truncate px-6 py-4 font-mono text-xs text-muted-foreground">
                {a.accountId}
              </td>
              <td className="px-6 py-4 text-xs font-semibold">
                {a.hasPassword ? (
                  <span className="text-primary font-bold">Yes</span>
                ) : (
                  <span className="text-muted-foreground">No</span>
                )}
              </td>
              <td className="px-6 py-4 text-xs text-muted-foreground">
                {when(a.tokenExpiresAt)}
              </td>
            </tr>
          ))}
        </StudioTable>
      ) : (
        <div className="space-y-4">
          {expiredCodes > 0 && (
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-primary/30 bg-primary/10 p-4 backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                <ShieldAlert className="size-4" />
                <span>
                  {expiredCodes} expired verification code{expiredCodes === 1 ? "" : "s"} ready to clear.
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                className="h-8 rounded-xl border-primary/30 text-xs font-bold text-primary hover:bg-primary/20"
                onClick={async () => {
                  setBusy(true);
                  try {
                    const result = await api<{ count: number }>("/admin/auth/verifications", { method: "DELETE" });
                    toast.success(`Cleared ${result.count} expired code${result.count === 1 ? "" : "s"}`);
                    await refresh();
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Could not clear codes");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Clear Expired Codes
              </Button>
            </div>
          )}

          <StudioTable
            empty="No pending verification codes"
            head={
              <>
                <th className="px-6 py-4">Identifier</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Created At</th>
                <th className="px-6 py-4">Expires At</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </>
            }
          >
            {codes.map((v) => (
              <tr key={v.id} className="transition-colors hover:bg-primary/5 group">
                <td className="px-6 py-4 text-xs font-bold text-foreground">
                  {v.identifier}
                </td>
                <td className="px-6 py-4 text-xs font-semibold">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      v.active
                        ? "bg-primary/15 text-primary border border-primary/30"
                        : "bg-muted text-muted-foreground border border-border/50"
                    }`}
                  >
                    {v.active ? "Pending" : "Expired"}
                  </span>
                </td>
                <td className="px-6 py-4 text-xs text-muted-foreground">
                  {when(v.createdAt)}
                </td>
                <td className="px-6 py-4 text-xs text-muted-foreground">
                  {when(v.expiresAt)}
                </td>
                <td className="px-6 py-4 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-xl text-xs font-semibold border-destructive/30 text-destructive hover:bg-destructive/10"
                    onClick={async () => {
                      await api(`/admin/auth/verifications/${v.id}`, { method: "DELETE" });
                      toast.success("Code removed");
                      await refresh();
                    }}
                  >
                    Remove
                  </Button>
                </td>
              </tr>
            ))}
          </StudioTable>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingRevoke)}
        title="Revoke this session?"
        body="That device will be signed out immediately."
        confirmLabel="Revoke"
        danger
        onCancel={() => setPendingRevoke(null)}
        onConfirm={async () => {
          if (!pendingRevoke) return;
          await api(`/admin/auth/sessions/${pendingRevoke}`, { method: "DELETE" });
          setPendingRevoke(null);
          toast.success("Session revoked");
          await refresh();
        }}
      />
      <ConfirmDialog
        open={Boolean(pendingUser)}
        title="End every session for this user?"
        body="They will need to sign in again on every device."
        confirmLabel="End sessions"
        danger
        onCancel={() => setPendingUser(null)}
        onConfirm={async () => {
          if (!pendingUser) return;
          await api(`/admin/auth/sessions?userId=${encodeURIComponent(pendingUser)}`, { method: "DELETE" });
          setPendingUser(null);
          toast.success("Sessions ended");
          await refresh();
        }}
      />
    </div>
  );
}

function StudioTable({
  head,
  children,
  empty,
}: {
  head: React.ReactNode;
  children: React.ReactNode;
  empty: string;
}) {
  const rows = Array.isArray(children) ? children : [children];
  const hasRows = rows.filter(Boolean).length > 0;
  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/60 backdrop-blur-md shadow-xl">
      <div className="overflow-x-auto pb-16 sm:pb-0 touch-pan-x no-scrollbar">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-border/60 bg-muted/60 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <tr>{head}</tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {hasRows ? (
              children
            ) : (
              <tr>
                <td colSpan={8} className="p-12 text-center text-xs font-semibold text-muted-foreground">
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatMini({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  value?: number;
  hint?: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/60 p-5 backdrop-blur-md transition-all duration-300 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
        <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 group-hover:scale-110 transition-transform">
          <Icon className="size-4" />
        </div>
      </div>
      <p className="text-3xl font-extrabold text-foreground tracking-tight">{value ?? 0}</p>
      {hint && <p className="mt-1.5 truncate text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
