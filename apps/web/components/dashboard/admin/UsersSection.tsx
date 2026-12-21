"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, ChevronDown, ChevronLeft, ChevronRight, CreditCard, Crown, Search, ShieldCheck, Trash2, UserCheck, UserPlus, UserRound, Users, UserX, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { Band, Nothing, SIDE, SideChoice } from "@/components/dashboard/kit";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type Role = "user" | "manager" | "admin" | "super_admin";
type Plan = "free" | "basic" | "pro" | "premium";
type Person = { id: string; full_name: string | null; avatar_url: string | null; email: string; roles: string[]; status: "active" | "disabled"; savedCount: number; plan: Plan | null; planProvider: string | null; created_at: string; country?: string | null };

const ROLES: { id: Role; label: string; note: string }[] = [
  { id: "user", label: "Member", note: "Uses the site" },
  { id: "manager", label: "Manager", note: "An old role. Sort them in Onboarding" },
  { id: "admin", label: "Admin", note: "Runs the site, and holds no plan" },
  { id: "super_admin", label: "Super admin", note: "Everything, other admins too" },
];
const PLANS: { id: Plan; label: string }[] = [{ id: "free", label: "Free" }, { id: "basic", label: "Basic" }, { id: "pro", label: "Pro" }, { id: "premium", label: "Premium" }];
const PAGE = 15;
const roleOf = (p: Person): Role => (["super_admin", "admin", "manager"] as const).find((r) => p.roles.includes(r)) ?? "user";
const isStaff = (p: Person) => ["admin", "super_admin"].includes(roleOf(p));
const pays = (p: Person) => Boolean(p.plan && p.plan !== "free");
const nameOf = (p: Person) => p.full_name || p.email.split("@")[0];
const isNew = (p: Person) => Date.now() - new Date(p.created_at).getTime() < 7 * 86_400_000;

const GROUPS: { id: string; label: string; icon: LucideIcon; fits: (p: Person) => boolean }[] = [
  { id: "all", label: "Everyone", icon: Users, fits: () => true },
  { id: "new", label: "New this week", icon: UserPlus, fits: isNew },
  { id: "paid", label: "On a paid plan", icon: CreditCard, fits: pays },
  { id: "free", label: "On the free plan", icon: UserRound, fits: (p) => p.plan === "free" },
  { id: "staff", label: "Admins", icon: ShieldCheck, fits: isStaff },
  { id: "off", label: "Switched off", icon: Ban, fits: (p) => p.status === "disabled" },
];

type Change = { person: Person; title: string; body: string; label: string; danger: boolean; done: string; run: () => Promise<unknown> };

/** Everyone with an account: find them, and change what they may do. */
export function UsersSection() {
  const qc = useQueryClient();
  const { me } = useAuth();
  const boss = Boolean(me?.roles?.includes("super_admin"));
  const [group, setGroup] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [change, setChange] = useState<Change | null>(null);
  const list = useQuery({ queryKey: ["admin-users"], queryFn: () => api<Person[]>("/admin/users") });
  const all = list.data ?? [];
  const q = search.trim().toLowerCase();
  const found = all.filter((p) => GROUPS.find((g) => g.id === group)!.fits(p) && (!q || `${p.full_name ?? ""} ${p.email}`.toLowerCase().includes(q)));
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const at = Math.min(page, pages - 1);
  const n = (fits: (p: Person) => boolean) => list.data && all.filter(fits).length.toLocaleString("en-US");
  const patch = (p: Person, what: string, body: object) => () => api(`/admin/users/${p.id}/${what}`, { method: "PATCH", body: JSON.stringify(body) });

  async function apply(c: Change) {
    try {
      await c.run();
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success(c.done);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Not saved. Try again.");
    }
    setChange(null);
  }
  return (
    <div className="grid grid-cols-1 gap-4">
      <Band
        title="Your people"
        note="Find someone, then press their name to change their role or plan."
        facts={[
          { icon: Users, label: "Accounts", value: n(() => true), on: all.length > 0 },
          { icon: UserPlus, label: "New this week", value: n(isNew), on: all.some(isNew) },
          { icon: CreditCard, label: "On a paid plan", value: n(pays), on: all.some(pays) },
          { icon: UserX, label: "Switched off", value: n((p) => p.status === "disabled"), on: all.some((p) => p.status === "disabled") },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-[calc(var(--nav-h)+1.25rem)] lg:self-start">
          <div className="relative mb-3">
            <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" aria-label="Search people" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Name or email" className="h-10 rounded-xl bg-card pl-10" />
          </div>
          <div className={cn(SIDE, "lg:static")}>
            {GROUPS.map((g) => <SideChoice key={g.id} on={group === g.id} icon={g.icon} label={g.label} count={all.filter(g.fits).length} onClick={() => { setGroup(g.id); setPage(0); setOpen(null); }} />)}
          </div>
        </aside>

        <section className="dash-panel min-w-0 self-start overflow-hidden rounded-2xl border border-border bg-card" aria-label="People">
          {list.isError ? <p className="p-7 text-sm">The accounts could not be loaded. <button type="button" onClick={() => void list.refetch()} className="cursor-pointer font-semibold text-primary underline">Try again</button></p> : !list.data ? (
            <div className="space-y-3 p-6">{Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}</div>
          ) : !found.length ? (
            <div className="flex p-6"><Nothing icon={UserRound} title="Nobody here">{q ? "Try another name or email, or look in Everyone." : "No account fits this group right now."}</Nothing></div>
          ) : (
            <ul className="divide-y divide-border">
              {found.slice(at * PAGE, (at + 1) * PAGE).map((p) => {
                const role = roleOf(p);
                const isOpen = open === p.id;
                const mine = p.id === me?.user.id;
                // Only a super admin may touch another one, and nobody locks themselves out.
                const locked = mine || (role === "super_admin" && !boss);
                return (
                  <li key={p.id} className={cn(isOpen && "bg-canvas")}>
                    <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.id)} className="flex w-full cursor-pointer items-center gap-4 px-5 py-3.5 text-left hover:bg-canvas sm:px-6">
                      <CreatorAvatar name={nameOf(p)} src={p.avatar_url} className={cn("size-10", p.status === "disabled" && "opacity-40 grayscale")} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold">{nameOf(p)}{mine && <span className="ml-2 text-[13px] font-normal text-muted-foreground">You</span>}</span>
                        <span className="block truncate text-sm text-muted-foreground">{p.email}</span>
                      </span>
                      <span className="flex shrink-0 flex-wrap justify-end gap-1.5 max-sm:max-w-28">
                        {p.status === "disabled" && <Tag className="bg-destructive/10 text-destructive">Switched off</Tag>}
                        {role !== "user" && <Tag className="bg-primary text-primary-foreground">{role === "super_admin" && <Crown className="size-3.5" />}{ROLES.find((r) => r.id === role)!.label}</Tag>}
                        {p.plan && (pays(p) || role === "user") && <Tag className={pays(p) ? "bg-emerald/12 text-emerald" : "bg-muted text-muted-foreground"}>{PLANS.find((x) => x.id === p.plan)?.label ?? p.plan}</Tag>}
                      </span>
                      <span className="w-28 shrink-0 text-right text-[13px] text-muted-foreground max-xl:hidden">{new Date(p.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                      <ChevronDown aria-hidden className={cn("size-5 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} />
                    </button>
                    {isOpen && (
                      <div className="grid gap-7 px-5 pb-7 pt-2 sm:px-6 2xl:grid-cols-2">
                        <fieldset disabled={locked}>
                          <legend className="mb-2 text-sm font-semibold">Role</legend>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {ROLES.filter((r) => r.id !== "manager" || role === "manager").map((r) => (
                              <Choice key={r.id} on={role === r.id} label={r.label} note={r.note} disabled={r.id === "super_admin" && !boss} onClick={() => setChange({ person: p, title: `Make ${nameOf(p)} ${r.id === "user" ? "a member" : r.id === "admin" ? "an admin" : r.id === "manager" ? "a manager" : "a super admin"}?`, body: `${r.id === "admin" || r.id === "super_admin" ? `They can change the whole site.${pays(p) ? " Their plan is removed." : ""}` : "They lose what the old role let them do."} They are signed out and sign in again.`, label: "Change role", danger: false, done: `${nameOf(p)} is now ${r.label.toLowerCase()}`, run: patch(p, "role", { role: r.id }) })} />
                            ))}
                          </div>
                          {locked && <p className="mt-3 text-[13px] text-muted-foreground">{mine ? "You cannot change your own account here." : "Only a super admin can change this account."}</p>}
                        </fieldset>
                        <div>
                          {isStaff(p) ? <><p className="mb-2 text-sm font-semibold">Plan</p><p className="rounded-xl bg-card px-4 py-3.5 text-sm text-muted-foreground">Admins have no plan. Everything is open to them.</p></> : (
                            <fieldset>
                              <legend className="mb-2 text-sm font-semibold">Plan{pays(p) && <span className="ml-2 font-normal text-muted-foreground">{p.planProvider === "admin" ? "Given by an admin" : `Paid with ${p.planProvider === "chapa" ? "Chapa" : p.planProvider === "polar" ? "Polar" : p.planProvider ?? "a card"}`}</span>}</legend>
                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {PLANS.map((x) => <Choice key={x.id} on={p.plan === x.id} label={x.label} onClick={() => setChange({ person: p, title: `Move ${nameOf(p)} to ${x.label}?`, body: `It starts now, without a payment.${pays(p) && p.planProvider !== "admin" ? " They paid for the plan they have. This ends it here, but does not stop or refund their payment." : ""}`, label: "Change plan", danger: false, done: `${nameOf(p)} is on ${x.label}`, run: patch(p, "plan", { plan: x.id }) })} />)}
                              </div>
                            </fieldset>
                          )}
                          <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-border pt-5">
                            <p className="mr-auto text-[13px] text-muted-foreground">Joined {new Date(p.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. {p.savedCount} saved.</p>
                            {!locked && <>
                              {p.status === "disabled" ? <Button variant="outline" onClick={() => void apply({ person: p, title: "", body: "", label: "", danger: false, done: `${nameOf(p)} can sign in again`, run: patch(p, "status", { status: "active" }) })}><UserCheck className="size-4" /> Switch on</Button> : <Button variant="outline" onClick={() => setChange({ person: p, title: `Switch off ${nameOf(p)}?`, body: "They are signed out and cannot sign in. Nothing is deleted, and you can switch them on again.", label: "Switch off", danger: true, done: `${nameOf(p)} is switched off`, run: patch(p, "status", { status: "disabled" }) })}><Ban className="size-4" /> Switch off</Button>}
                              <Button variant="outline" className="text-destructive hover:border-destructive hover:bg-destructive/10" onClick={() => setChange({ person: p, title: `Delete ${nameOf(p)} for good?`, body: "Their account, profile, applications and messages are gone. You cannot undo this. To only keep them out, switch the account off.", label: "Delete account", danger: true, done: `${nameOf(p)} was deleted`, run: () => api(`/admin/users/${p.id}`, { method: "DELETE" }) })}><Trash2 className="size-4" /> Delete</Button>
                            </>}
                          </div>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-4 border-t border-border px-5 py-4 sm:px-6">
              <p className="text-sm tabular-nums text-muted-foreground">{at * PAGE + 1} to {Math.min(found.length, (at + 1) * PAGE)} of {found.length}</p>
              <div className="flex gap-2">
                <Button variant="outline" disabled={at === 0} onClick={() => setPage(at - 1)}><ChevronLeft className="size-4" /> Back</Button>
                <Button variant="outline" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next <ChevronRight className="size-4" /></Button>
              </div>
            </nav>
          )}
        </section>
      </div>
      <ConfirmDialog open={change !== null} title={change?.title ?? ""} body={change?.body} confirmLabel={change?.label} danger={change?.danger} onCancel={() => setChange(null)} onConfirm={async () => { if (change) await apply(change); }} />
    </div>
  );
}

const Tag = ({ className, children }: { className: string; children: React.ReactNode }) => <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-[13px] font-medium", className)}>{children}</span>;

function Choice({ on, label, note, disabled, onClick }: { on: boolean; label: string; note?: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={() => !on && onClick()} className={cn("rounded-xl border-2 px-4 py-3 text-left disabled:cursor-not-allowed disabled:opacity-50", on ? "border-primary bg-primary-soft" : "cursor-pointer border-border bg-card enabled:hover:border-primary")}>
      <span className={cn("block text-sm font-semibold", on && "text-primary")}>{label}</span>
      {note && <span className="block text-[13px] leading-snug text-muted-foreground">{note}</span>}
    </button>
  );
}
