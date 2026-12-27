"use client";

import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Bot, FilePen, Briefcase, Check, Crown, Eye, EyeOff, FileText, HeartHandshake, Landmark, Megaphone, MessagesSquare, PenLine, Plane, Flame, Gem, GraduationCap, History, ImageIcon, KeyRound, Layers, Pencil, Plus, Rocket, RotateCcw, ShieldCheck, Sparkles, Sprout, Star, Trash2, Trophy, X, Zap, type LucideIcon } from "lucide-react";
import { FREE_PLAN, PLANS } from "@finders/shared";
import { toast } from "sonner";
import { Switch } from "@/components/dashboard/kit";
import { PageActions } from "@/components/studio/page";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type Switches = { chat: boolean; saves: boolean; applications: boolean; professors: boolean; aiArticles: boolean; aiImages: boolean; resumeChat: boolean; ownApiChat: boolean; counsellors: boolean; admissionHelp: boolean; practice: boolean; shortlist: boolean; quill: boolean; adFree: boolean; writer: boolean };
type Mode = "preview" | "hide";
type Limits = { chatPerDay: number; chatHistoryLimit: number; saveLimit: number; trackerLimit: number; professorLimit: number };
type PlanRow = Switches & Limits & { id: string; name?: string; tagline?: string; usd?: number; etb?: number; polarProductId?: string | null; popular?: boolean };
type Details = Pick<PlanRow, "id" | "name" | "tagline" | "usd" | "etb" | "polarProductId" | "popular">;

/** From this number on, the site shows "unlimited". */
const NO_LIMIT = 10_000;
const DEFAULTS: { id: string; name: string; usd: number; tagline: string }[] = [FREE_PLAN, ...PLANS].map((p) => ({ id: p.id, name: p.name, usd: p.usd, tagline: p.tagline }));
const ICONS: Record<string, LucideIcon> = { free: Sprout, basic: Star, pro: Zap, premium: Crown };
const OTHER_ICONS = [Flame, Rocket, Gem, Trophy, ShieldCheck, Layers];
const iconOf = (id: string) => ICONS[id] ?? OTHER_ICONS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % OTHER_ICONS.length];

const FEATURES: { key: keyof Switches; limit?: keyof Limits; label: string; note: string; icon: LucideIcon; /** Goes on and off with the row above it. */ follows?: true; /** A whole page: when a plan lacks it, show a preview or hide it. */ page?: true }[] = [
  { key: "chat", limit: "chatPerDay", label: "AI advisor", note: "Questions a day", icon: Bot },
  { key: "chat", limit: "chatHistoryLimit", label: "Saved chats", note: "Chats kept", icon: History, follows: true },
  { key: "saves", limit: "saveLimit", label: "Saved scholarships", note: "In the shortlist", icon: Bookmark },
  { key: "applications", limit: "trackerLimit", label: "Application tracker", note: "Applications", icon: Briefcase },
  { key: "professors", limit: "professorLimit", label: "Professor tracker", note: "Professors", icon: GraduationCap },
  { key: "aiArticles", label: "AI articles", note: "Write guides with AI", icon: Sparkles },
  { key: "aiImages", label: "AI images", note: "Make pictures with AI", icon: ImageIcon },
  { key: "resumeChat", label: "Chat about a CV", note: "Attach a file to a question", icon: FileText },
  { key: "ownApiChat", label: "Own AI key", note: "They pay OpenRouter themselves", icon: KeyRound },
  { key: "counsellors", label: "Counsellors", note: "Find, message and book", icon: MessagesSquare, page: true },
  { key: "admissionHelp", label: "Admission help", note: "A counsellor follows the application", icon: Plane, page: true },
  { key: "practice", label: "Essay and interview practice", note: "Story builder and timed questions", icon: PenLine, page: true },
  { key: "shortlist", label: "University shortlist", note: "Chances at 1,080 universities", icon: Landmark, page: true },
  { key: "quill", label: "Quill writing helper", note: "Drafts letters for a tracked application", icon: HeartHandshake },
  { key: "writer", label: "Writing studio", note: "Essays and a LaTeX resume, saved to Drive", icon: FilePen },
  { key: "adFree", label: "No ads", note: "Browse without adverts", icon: Megaphone },
];

/** Features with a place on the site to show as a preview or to hide. AI articles and images are writer tools, and No ads has nothing to show. */
const WITH_MODE = new Set<string>(["chat", "saves", "applications", "professors", "resumeChat", "ownApiChat", "counsellors", "admissionHelp", "practice", "shortlist", "quill", "writer"]);

export function PlanFeatures() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["admin-plans"], queryFn: () => api<PlanRow[]>("/admin/plans"), staleTime: 5 * 60 * 1000 });
  const modes = useQuery({ queryKey: ["admin-plan-modes"], queryFn: () => api<Record<string, Mode>>("/admin/plans/modes"), staleTime: 5 * 60 * 1000 });
  const setMode = async (key: string, mode: Mode) => {
    qc.setQueryData(["admin-plan-modes"], { ...modes.data, [key]: mode });
    try {
      await api("/admin/plans/modes", { method: "PATCH", body: JSON.stringify({ [key]: mode }) });
      toast.success(mode === "hide" ? "Hidden for plans without it" : "Shown as a preview for plans without it");
    } catch {
      void modes.refetch();
      toast.error("Not saved. Try again.");
    }
  };
  const [draft, setDraft] = useState<Record<string, PlanRow>>({});
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ plan: Details; isNew: boolean } | null>(null);
  const [asking, setAsking] = useState<{ plan: PlanRow; what: "delete" | "reset" } | null>(null);

  if (list.isError) return <p className="py-10 text-sm">The plans could not be loaded. <button type="button" onClick={() => void list.refetch()} className="cursor-pointer font-semibold text-primary underline">Try again</button></p>;
  if (!list.data) return <TableSkeleton rows={10} />;
  const rows = list.data.map((row) => draft[row.id] ?? row);
  const popular = rows.find((r) => r.popular)?.id ?? "pro";
  const changed = Object.keys(draft);
  const nameOf = (r: Details) => r.name || DEFAULTS.find((d) => d.id === r.id)?.name || r.id;
  const patch = (row: PlanRow, next: Partial<PlanRow>) => setDraft((d) => ({ ...d, [row.id]: { ...row, ...next } }));

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await work();
      await Promise.all([qc.invalidateQueries({ queryKey: ["admin-plans"] }), qc.invalidateQueries({ queryKey: ["public-plans"] })]);
      toast.success(done);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Not saved. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  const saveAll = async () => {
    if (await run(() => Promise.all(changed.map((id) => api(`/admin/plans/${id}`, { method: "PATCH", body: JSON.stringify(draft[id]) }))), "Plans saved")) setDraft({});
  };

  return (
    <div>
      <PageActions>
        <Button onClick={() => setEditing({ isNew: true, plan: { id: "", name: "", tagline: "", usd: 29, etb: 3500, polarProductId: "", popular: false } })}><Plus className="size-4" /> New plan</Button>
      </PageActions>
      <p className="mb-4 text-[13px] text-muted-foreground">Each column is one plan. Changes reach the pricing page and everyone on that plan when you save.</p>

      <div className="dash-surface dash-rise overflow-x-auto">
        <table className="w-full border-collapse text-left" style={{ minWidth: `${15 + rows.length * 13}rem` }}>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-72 bg-card p-6 align-top font-normal max-sm:w-44 max-sm:p-4">
                <span className="block text-base font-semibold text-foreground">What people get</span>
                <span className="mt-1 block text-[13px] text-muted-foreground">Each row is a feature, each column a plan.</span>
                <ul className="mt-5 space-y-2.5 text-[13px] text-muted-foreground max-sm:hidden">
                  <li className="flex items-center gap-2.5"><span aria-hidden className="relative h-4 w-7 shrink-0 rounded-full bg-primary"><span className="absolute left-3.5 top-0.5 size-3 rounded-full bg-primary-foreground" /></span>The plan has it</li>
                  <li className="flex items-center gap-2.5"><span aria-hidden className="grid h-5 w-7 shrink-0 place-items-center rounded-md border border-input text-[10px] font-semibold text-foreground">20</span>How many it allows</li>
                  <li className="flex items-center gap-2.5"><Eye aria-hidden className="size-4 shrink-0 text-primary" />What plans without it see</li>
                </ul>
              </th>
              {rows.map((row) => {
                const Icon = iconOf(row.id);
                const top = row.id === popular;
                return (
                  <th key={row.id} scope="col" className={cn("relative border-l border-border p-5 align-top font-normal", top && "bg-primary-soft")}>
                    <div className="flex items-center justify-between gap-2">
                      <span aria-hidden className={cn("relative grid size-10 place-items-center rounded-xl shadow-sm", top ? "bg-primary text-primary-foreground" : "border border-primary-border bg-primary-soft text-primary")}><Icon className="size-5" /></span>
                      <span className="relative flex">
                        <IconButton label={`Edit ${nameOf(row)}`} onClick={() => setEditing({ plan: row, isNew: false })}><Pencil className="size-4" /></IconButton>
                        {!DEFAULTS.some((d) => d.id === row.id) ? <IconButton label={`Delete ${nameOf(row)}`} onClick={() => setAsking({ plan: row, what: "delete" })}><Trash2 className="size-4" /></IconButton> : row.id !== "free" && <IconButton label={`Reset ${nameOf(row)} to its first price`} onClick={() => setAsking({ plan: row, what: "reset" })}><RotateCcw className="size-4" /></IconButton>}
                      </span>
                    </div>
                    <p className="relative mt-4 flex items-center gap-2 text-[15px] font-semibold">{nameOf(row)}{draft[row.id] && <span className="size-2 rounded-full bg-[#ffb802]" title="Not saved yet" />}</p>
                    <p className="relative mt-1 st-figure">${row.usd ?? 0}<span className={"text-sm font-normal tracking-normal text-muted-foreground"}> a month</span></p>
                    <p className={"relative mt-2 text-[13px] tabular-nums text-muted-foreground"}>{row.id === "free" ? "Free for everyone" : `${(row.etb ?? 0).toLocaleString("en-US")} ETB with Chapa`}</p>
                    <p className={"relative mt-3 min-h-10 text-[13px] leading-snug"}>{row.tagline || DEFAULTS.find((d) => d.id === row.id)?.tagline}</p>
                    {top ? <p className="relative mt-3 inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-[12px] font-semibold text-primary"><span className="size-1.5 rounded-full bg-primary" /> Most popular</p> : row.id !== "free" && !row.polarProductId && <p className="mt-3 text-[13px] font-medium text-amber">No Polar ID, so cards cannot pay</p>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {FEATURES.map((f) => (
              <tr key={f.label} className="group border-t border-border transition-colors">
                <th scope="row" className="sticky left-0 z-10 bg-card px-6 py-4 font-normal transition-colors group-hover:bg-primary-soft/40 max-sm:px-4">
                  <span className="flex items-center gap-3.5">
                    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-primary-soft/60 text-primary max-sm:hidden"><f.icon className="size-[18px]" /></span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{f.label}</span>
                      <span className="block text-[13px] text-muted-foreground">{f.note}</span>
                      {WITH_MODE.has(f.key) && !f.follows && (() => {
                        const mode = modes.data?.[f.key] ?? "preview";
                        return (
                          <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
                            <span className="whitespace-nowrap text-muted-foreground">Without it:</span>
                            <span role="radiogroup" aria-label={`What plans without ${f.label} see`} className="inline-flex rounded-md border border-border bg-canvas p-0.5">
                              {(["preview", "hide"] as const).map((m) => (
                                <button key={m} type="button" role="radio" aria-checked={mode === m} title={m === "preview" ? "They see the page with an upgrade card" : "They do not see it at all"} onClick={() => mode !== m && void setMode(f.key, m)} className={cn("flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 font-medium transition-colors", mode === m ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                                  {m === "preview" ? <Eye className="size-3" /> : <EyeOff className="size-3" />}{m === "preview" ? "Preview" : "Hidden"}
                                </button>
                              ))}
                            </span>
                          </span>
                        );
                      })()}
                    </span>
                  </span>
                </th>
                {rows.map((row) => {
                  const on = Boolean(row[f.key]);
                  const amount = f.limit ? Number(row[f.limit]) : 0;
                  return (
                    <td key={row.id} className={cn("border-l border-border px-5 py-4 align-middle transition-colors group-hover:bg-primary-soft/40", row.id === popular && "bg-primary-soft/50")}>
                      <div className="flex min-h-10 items-center gap-3">
                        {f.follows ? <span className="w-10 shrink-0 text-center text-[11px] leading-tight text-muted-foreground" title="Goes on and off with the AI advisor"></span> : <Switch on={on} label={`${f.label} on ${nameOf(row)}`} onChange={(next) => patch(row, { [f.key]: next })} />}
                        {!on ? <span className="text-[13px] text-muted-foreground">Not included</span> : !f.limit ? <span className="flex items-center gap-1.5 text-[13px] font-medium text-foreground"><Check className="size-3.5 text-primary" /> Included</span> : (
                          <span className="flex items-center gap-2">
                            {amount >= NO_LIMIT
                              ? <span className="grid h-9 w-20 place-items-center rounded-lg bg-primary-soft text-[13px] font-semibold text-primary">No limit</span>
                              : <input type="number" min={0} aria-label={`${f.label} on ${nameOf(row)}, ${f.note.toLowerCase()}`} value={amount} onChange={(e) => patch(row, { [f.limit!]: Math.max(0, Number(e.target.value)) })} className="h-9 w-20 rounded-lg border border-input bg-card px-2 text-center text-sm font-semibold tabular-nums outline-none transition-[border-color,box-shadow] hover:border-primary/50 focus:border-primary focus:ring-4 focus:ring-primary/15" />}
                            <button type="button" aria-pressed={amount >= NO_LIMIT} onClick={() => patch(row, { [f.limit!]: amount >= NO_LIMIT ? 100 : NO_LIMIT })} className="cursor-pointer whitespace-nowrap rounded-md px-1.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                              {amount >= NO_LIMIT ? "Set a limit" : "No limit"}
                            </button>
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {changed.length > 0 && (
        <div role="status" className="sticky bottom-5 z-20 mx-auto mt-6 flex w-fit max-w-full flex-wrap items-center gap-3 rounded-2xl border border-primary-border bg-card py-3 pl-5 pr-3 shadow-xl">
          <p className="mr-3 text-sm font-medium">{changed.length === 1 ? `${nameOf(draft[changed[0]])} has changes` : `${changed.length} plans have changes`}</p>
          <button type="button" disabled={busy} onClick={() => setDraft({})} className="h-10 cursor-pointer rounded-lg px-4 text-[13px] font-semibold hover:bg-muted">Undo</button>
          <Button disabled={busy} onClick={() => void saveAll()}><Check className="size-4" /> {busy ? "Saving\u2026" : "Save"}</Button>
        </div>
      )}

      {editing && (
        <PlanForm
          {...editing}
          taken={rows.map((r) => r.id)}
          isPopular={editing.plan.popular ?? editing.plan.id === popular}
          busy={busy}
          onClose={() => setEditing(null)}
          onSave={async (plan) => {
            const ok = await run(() => (editing.isNew ? api("/admin/plans", { method: "POST", body: JSON.stringify(plan) }) : api(`/admin/plans/${plan.id}`, { method: "PATCH", body: JSON.stringify(plan) })), `${plan.name} saved`);
            if (!ok) return;
            // Limits changed before the form was opened stay in the draft, with the new details.
            setDraft((d) => (d[plan.id] ? { ...d, [plan.id]: { ...d[plan.id], ...plan } } : d));
            setEditing(null);
          }}
        />
      )}
      <ConfirmDialog
        open={asking !== null}
        title={asking?.what === "delete" ? `Delete the ${asking && nameOf(asking.plan)} plan?` : `Reset ${asking ? nameOf(asking.plan) : ""}?`}
        body={asking?.what === "delete" ? "It leaves the pricing page now. You cannot undo this." : "The dollar price and text go back to the first ones. The ETB price becomes 0 and the Polar ID is removed, so people cannot buy it until you fill them in."}
        confirmLabel={asking?.what === "delete" ? "Delete plan" : "Reset"}
        onCancel={() => setAsking(null)}
        onConfirm={async () => {
          if (!asking) return;
          const { plan, what } = asking;
          const first = DEFAULTS.find((d) => d.id === plan.id);
          const ok = await (what === "delete" ? run(() => api(`/admin/plans/${plan.id}`, { method: "DELETE" }), `${nameOf(plan)} deleted`) : run(() => api(`/admin/plans/${plan.id}`, { method: "PATCH", body: JSON.stringify({ ...plan, name: first?.name, usd: first?.usd, tagline: first?.tagline, etb: 0, polarProductId: null, popular: plan.id === "pro" }) }), `${nameOf(plan)} reset`));
          if (ok) setDraft((d) => Object.fromEntries(Object.entries(d).filter(([id]) => id !== plan.id)));
          setAsking(null);
        }}
      />
    </div>
  );
}

const IconButton = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">{children}</button>;

function PlanForm({ plan, isNew, taken, isPopular, busy, onClose, onSave }: { plan: Details; isNew: boolean; taken: string[]; isPopular: boolean; busy: boolean; onClose: () => void; onSave: (plan: Details) => void }) {
  const first = DEFAULTS.find((d) => d.id === plan.id);
  const [form, setForm] = useState({ name: plan.name || first?.name || "", tagline: plan.tagline || first?.tagline || "", usd: plan.usd ?? 0, etb: plan.etb ?? 0, polarProductId: plan.polarProductId ?? "", popular: isPopular });
  const set = (next: Partial<typeof form>) => setForm((f) => ({ ...f, ...next }));
  const id = isNew ? form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : plan.id;
  const free = plan.id === "free";
  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-scrim/45 p-4" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-form"
        className="mx-auto my-8 w-full max-w-xl rounded-2xl bg-card p-6 shadow-2xl sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!id) return void toast.error("Use some English letters in the name.");
          if (isNew && taken.includes(id)) return void toast.error("There is already a plan with this name.");
          onSave({ id, ...form, name: form.name.trim(), tagline: form.tagline.trim(), polarProductId: form.polarProductId.trim() || null });
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="plan-form" className="text-xl font-semibold tracking-[-0.02em]">{isNew ? "New plan" : `Edit ${form.name}`}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 -mt-1 grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X className="size-5" /></button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Row label="Name" wide><Input autoFocus required maxLength={60} value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Starter" className="h-10" /></Row>
          <Row label="One line about it" wide><Input maxLength={160} value={form.tagline} onChange={(e) => set({ tagline: e.target.value })} placeholder="For people who are just starting" className="h-10" /></Row>
          <Row label="US dollars a month"><Input type="number" min={0} disabled={free} value={form.usd} onChange={(e) => set({ usd: Number(e.target.value) })} className="h-10" /></Row>
          <Row label="ETB a month, with Chapa"><Input type="number" min={0} disabled={free} value={form.etb} onChange={(e) => set({ etb: Number(e.target.value) })} className="h-10" /></Row>
          {!free && <Row label="Polar product ID" wide note="From your product page on Polar. Card payments need it."><Input value={form.polarProductId} onChange={(e) => set({ polarProductId: e.target.value })} placeholder="52f9790f-" className="h-10 font-mono text-[13px]" /></Row>}
        </div>
        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl bg-canvas px-5 py-4">
          <div><p className="font-semibold">Most popular</p><p className="text-[13px] text-muted-foreground">Stands out on the pricing page.</p></div>
          <Switch on={form.popular} label="Most popular" onChange={(popular) => set({ popular })} />
        </div>
        <div className="mt-7 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? "Saving\u2026" : isNew ? "Add plan" : "Save"}</Button>
        </div>
      </form>
    </div>
  );
}

const Row = ({ label, wide, note, children }: { label: string; wide?: boolean; note?: string; children: ReactNode }) => <label className={cn("block", wide && "sm:col-span-2")}><span className="mb-1.5 block text-sm font-semibold">{label}</span>{children}{note && <span className="mt-1.5 block text-[13px] text-muted-foreground">{note}</span>}</label>;
