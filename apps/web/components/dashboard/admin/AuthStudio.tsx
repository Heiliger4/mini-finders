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
  CheckCircle2,
  Clock,
  Laptop,
  Copy,
  LogOut,
  Lock,
  Globe,
  Trash2,
  LayoutDashboard,
  ShieldAlert,
} from "lucide-react";
import { api } from "@/lib/api";
import { Band, Panel, SideChoice, SideLabel, WithSide } from "@/components/dashboard/kit";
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
  { id: "people", label: "People", icon: Users },
  { id: "sessions", label: "Devices", icon: KeyRound },
  { id: "accounts", label: "Sign-in methods", icon: UserCheck },
  { id: "codes", label: "Codes", icon: QrCode },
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
    <WithSide
      label="Sign-in tools"
      side={
        <>
          {TABS.map((t) => <SideChoice key={t.id} on={tab === t.id} icon={t.icon} label={t.label} onClick={() => setTab(t.id)} />)}
          {tab === "people" && <><SideLabel>Show</SideLabel>{([["all", "Everyone"], ["verified", "Email confirmed"], ["unverified", "Not confirmed"], ["staff", "Admins and managers"]] as const).map(([id, label]) => <SideChoice key={id} on={peopleFilter === id} label={label} onClick={() => setPeopleFilter(id)} />)}</>}
          <button type="button" disabled={overview.isFetching} onClick={() => void refresh()} className="flex cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground lg:mt-1 lg:border-t lg:border-border"><RotateCw className={cn("size-4", overview.isFetching && "animate-spin")} /> Refresh</button>
        </>
      }
    >
    <div className="space-y-4">
      {tab !== "overview" && (
        <div className="relative w-full max-w-md">
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or address" className="h-10 bg-card pl-10" />
        </div>
      )}

      {overview.isLoading ? (
        <>
          <StatRowSkeleton />
          <TableSkeleton rows={8} />
        </>
      ) : tab === "overview" ? (
        <div className="grid grid-cols-1 gap-4">
          <Band
            title="Who can sign in"
            note="Accounts, the devices they use, and the codes we sent."
            facts={[
              { icon: Users, label: "Accounts", value: data && String(data.users), note: data ? `${data.unverified} not confirmed` : undefined },
              { icon: Laptop, label: "Signed in now", value: data && String(data.activeSessions), note: data ? `of the last ${data.totalSessions}` : undefined },
              { icon: Lock, label: "Ways to sign in", value: data && String(data.accounts), note: data ? `${data.credentialAccounts} password, ${data.oauthAccounts} other` : undefined },
              { icon: QrCode, label: "Codes waiting", value: data && String(data.pendingVerifications), on: Boolean(data?.pendingVerifications) },
            ]}
          />
          <Panel icon={Globe} title="How people sign in">
            <ul className="grid gap-2 sm:grid-cols-2">
              {Object.entries(data?.providers ?? {}).map(([k, v]) => <li key={k} className="flex items-center justify-between rounded-xl bg-canvas px-4 py-3 text-sm"><span className="font-medium first-letter:uppercase">{k === "credential" ? "Email and password" : k}</span><span className="font-semibold tabular-nums">{v}</span></li>)}
            </ul>
          </Panel>
        </div>
      ) : tab === "people" ? (
        <div className="space-y-4">
          <StudioTable
            empty="No users match this filter"
            head={
              <>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Roles</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Sessions</th>
                <th className="px-5 py-3">Last Seen</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </>
            }
          >
            {people.map((u) => (
              <tr key={u.id} className="transition-colors hover:bg-primary-soft group">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary font-semibold text-[13px]">
                      {(u.name || u.email)[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                        {u.name || "n/a"}
                      </p>
                      <p className="text-[13px] text-muted-foreground">{u.email}</p>
                      <p className="text-xs text-muted-foreground/80 mt-0.5">
                        {u.providers.join(", ") || "no provider"}
                        {u.locale ? ` · ${u.locale}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${
                      u.emailVerified
                        ? "bg-primary-soft text-primary"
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
                <td className="px-5 py-3 text-[13px] capitalize font-semibold text-foreground">
                  {u.roles.join(", ") || "user"}
                </td>
                <td className="px-5 py-3 text-[13px] font-medium capitalize">
                  <span className="rounded-full bg-secondary/50 px-2.5 py-1 text-[13px] font-semibold text-secondary-foreground">
                    {u.plan ?? "free"}
                  </span>
                </td>
                <td className="px-5 py-3 text-[13px] font-medium text-muted-foreground">
                  {u.sessionCount} session{u.sessionCount === 1 ? "" : "s"} · {u.accountCount} account{u.accountCount === 1 ? "" : "s"}
                </td>
                <td className="px-5 py-3 text-[13px] text-muted-foreground">
                  {when(u.lastSeen)}
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-[13px] border-border/60 hover:border-primary-border hover:text-primary"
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
                      className="h-9 text-[13px] text-muted-foreground hover:text-foreground"
                      onClick={() => void copy(u.id, "User ID")}
                    >
                      <Copy className="size-3.5 mr-1" /> Copy ID
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-9 text-[13px] text-destructive hover:bg-destructive/10 hover:text-destructive"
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
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">IP Address</th>
              <th className="px-5 py-3">Device / Client</th>
              <th className="px-5 py-3">Status & Expiry</th>
              <th className="px-5 py-3">Created At</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </>
          }
        >
          {sessions.map((s) => (
            <tr key={s.id} className="transition-colors hover:bg-primary-soft group">
              <td className="px-5 py-3 font-semibold text-foreground">
                <p className="font-semibold group-hover:text-primary transition-colors">{s.name}</p>
                <p className="text-[13px] text-muted-foreground">{s.email}</p>
              </td>
              <td className="px-5 py-3 text-[13px] font-mono text-muted-foreground">
                {s.ipAddress ?? "n/a"}
              </td>
              <td className="max-w-[240px] px-5 py-3 text-[13px]">
                <p className="font-semibold text-foreground">{deviceLabel(s.userAgent)}</p>
                <p className="truncate text-xs text-muted-foreground">{s.userAgent ?? "n/a"}</p>
              </td>
              <td className="px-5 py-3 text-[13px] font-medium">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${
                    s.active
                      ? "bg-primary-soft text-primary"
                      : "bg-muted text-muted-foreground border border-border/50"
                  }`}
                >
                  {s.active ? "Active" : "Expired"} · {when(s.expiresAt)}
                </span>
              </td>
              <td className="px-5 py-3 text-[13px] text-muted-foreground">
                {when(s.createdAt)}
              </td>
              <td className="px-5 py-3 text-right">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 text-[13px] border-destructive/30 text-destructive hover:bg-destructive/10"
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
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Provider</th>
              <th className="px-5 py-3">Issuer</th>
              <th className="px-5 py-3">Account ID</th>
              <th className="px-5 py-3">Password</th>
              <th className="px-5 py-3">Token Expiry</th>
            </>
          }
        >
          {accounts.map((a) => (
            <tr key={a.id} className="transition-colors hover:bg-primary-soft group">
              <td className="px-5 py-3 font-semibold text-foreground">
                <p className="font-semibold group-hover:text-primary transition-colors">{a.name}</p>
                <p className="text-[13px] text-muted-foreground">{a.email}</p>
              </td>
              <td className="px-5 py-3 text-[13px] font-semibold capitalize">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[13px] font-semibold text-primary border border-primary-border">
                  {a.providerId}
                </span>
              </td>
              <td className="max-w-[180px] truncate px-5 py-3 text-[13px] text-muted-foreground">
                {a.issuer || "n/a"}
              </td>
              <td className="max-w-[180px] truncate px-5 py-3 font-mono text-[13px] text-muted-foreground">
                {a.accountId}
              </td>
              <td className="px-5 py-3 text-[13px] font-semibold">
                {a.hasPassword ? (
                  <span className="text-primary font-semibold">Yes</span>
                ) : (
                  <span className="text-muted-foreground">No</span>
                )}
              </td>
              <td className="px-5 py-3 text-[13px] text-muted-foreground">
                {when(a.tokenExpiresAt)}
              </td>
            </tr>
          ))}
        </StudioTable>
      ) : (
        <div className="space-y-4">
          {expiredCodes > 0 && (
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-primary-soft p-4">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-primary">
                <ShieldAlert className="size-4" />
                <span>
                  {expiredCodes} expired verification code{expiredCodes === 1 ? "" : "s"} ready to clear.
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                className="h-9 border-primary-border text-[13px] text-primary hover:bg-primary-muted"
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
                <th className="px-5 py-3">Identifier</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Created At</th>
                <th className="px-5 py-3">Expires At</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </>
            }
          >
            {codes.map((v) => (
              <tr key={v.id} className="transition-colors hover:bg-primary-soft group">
                <td className="px-5 py-3 text-[13px] font-semibold text-foreground">
                  {v.identifier}
                </td>
                <td className="px-5 py-3 text-[13px] font-semibold">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${
                      v.active
                        ? "bg-primary-soft text-primary"
                        : "bg-muted text-muted-foreground border border-border/50"
                    }`}
                  >
                    {v.active ? "Pending" : "Expired"}
                  </span>
                </td>
                <td className="px-5 py-3 text-[13px] text-muted-foreground">
                  {when(v.createdAt)}
                </td>
                <td className="px-5 py-3 text-[13px] text-muted-foreground">
                  {when(v.expiresAt)}
                </td>
                <td className="px-5 py-3 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-[13px] border-destructive/30 text-destructive hover:bg-destructive/10"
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
    </WithSide>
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
    <div className="overflow-hidden dash-panel rounded-2xl border border-border bg-card">
      <div className="overflow-x-auto pb-16 sm:pb-0 touch-pan-x no-scrollbar">
        <table className="w-full text-left text-[13px] sm:text-sm">
          <thead className="border-b border-border/60 text-[13px] font-semibold text-muted-foreground">
            <tr>{head}</tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {hasRows ? (
              children
            ) : (
              <tr>
                <td colSpan={8} className="p-12 text-center text-[13px] font-semibold text-muted-foreground">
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
