"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AD_PLACEMENTS } from "@finders/shared";
import { BookOpen, Eye, Home, ImageUp, LayoutDashboard, Megaphone, MousePointerClick, PanelRight, Pencil, Percent, Plus, Search, Trash2, Users, GraduationCap, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { AdStrip } from "@/components/ads/Ads";
import { Band, Nothing, ON_BLUE, Panel, SIDE, SideChoice, Switch } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Textarea } from "@/components/ui/input";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { Ad } from "@/lib/types";

type Placement = (typeof AD_PLACEMENTS)[number]["value"];
type AdRow = Ad & { placement: string; active: boolean; impressions: number; clicks: number; ctr: number };

/** Each page as it looks from top to bottom: plain names are what is there, and the rest are places for an ad. */
type Slot = { slot: Placement; label: string };
const PAGES: { id: string; label: string; icon: LucideIcon; map: (string | Slot)[] }[] = [
  { id: "home", label: "Home page", icon: Home, map: ["Big opening", { slot: "home-hero", label: "Under the opening" }, "Latest scholarships", { slot: "home-after-latest", label: "Under the latest scholarships" }, "What Finders does", { slot: "home-mid", label: "Under what Finders does" }, "Features", { slot: "home-bottom", label: "Under the features" }, "Guides", { slot: "home-after-guides", label: "Under the guides" }, { slot: "home-pre-cta", label: "Above the sign-up" }, "Sign up"] },
  { id: "find", label: "Find scholarships", icon: Search, map: [{ slot: "find-top", label: "Top of the page" }, "Filters and results"] },
  { id: "guides", label: "Guides", icon: BookOpen, map: [{ slot: "guides-top", label: "Top of all guides" }, "List of guides", { slot: "guide-detail", label: "Inside a guide" }] },
  { id: "creators", label: "Counsellors", icon: Users, map: [{ slot: "creators-top", label: "Top of the page" }, "List of counsellors"] },
  { id: "scholarship", label: "Scholarship page", icon: GraduationCap, map: ["About the scholarship", { slot: "scholarship-detail", label: "In the text" }, "How to apply", { slot: "scholarship-detail-cards", label: "Small cards" }] },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, map: [{ slot: "dashboard", label: "In the dashboard" }] },
  { id: "site", label: "Side column", icon: PanelRight, map: [{ slot: "sidebar", label: "Side column, many pages" }] },
];
const slotsOf = (id: string) => PAGES.find((p) => p.id === id)!.map.filter((x) => typeof x !== "string");
const EMPTY = { title: "", link_url: "", description: "", image_url: "", phone: "", email: "", active: true };
const nf = (n: number) => n.toLocaleString("en-US");

export function AdsSection() {
  const qc = useQueryClient();
  const [page, setPage] = useState(PAGES[0].id);
  const [slot, setSlot] = useState<Placement>("home-hero");
  const [form, setForm] = useState<(typeof EMPTY & { id?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [leaving, setLeaving] = useState<AdRow | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const ads = useQuery({ queryKey: ["admin-ads"], queryFn: () => api<AdRow[]>("/admin/ads/analytics") });
  const all = ads.data ?? [];
  const here = all.filter((a) => a.placement === slot);
  const countAt = (s: string) => all.filter((a) => a.placement === s).length;
  const views = all.reduce((n, a) => n + a.impressions, 0);
  const clicks = all.reduce((n, a) => n + a.clicks, 0);
  const running = all.filter((a) => a.active).length;
  const place = slotsOf(page).find((s) => s.slot === slot);
  const set = (next: Partial<typeof EMPTY>) => setForm((f) => f && { ...f, ...next });

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    let ok = true;
    try {
      await work();
      await qc.invalidateQueries({ queryKey: ["admin-ads"] });
      toast.success(done);
    } catch (err) {
      ok = false;
      toast.error(err instanceof Error ? err.message : "Not saved. Try again.");
    }
    setBusy(false);
    return ok;
  }
  async function upload(f: File) {
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", f);
      set({ image_url: (await api<{ url: string }>("/uploads/image?kind=ads", { method: "POST", body })).url });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The picture was not uploaded.");
    }
    setUploading(false);
  }
  return (
    <div className="grid grid-cols-1 gap-4">
      <Band
        title="Your ads"
        note="Choose a page, choose a place on it, and put an ad there."
        action={<Button className={ON_BLUE} onClick={() => setForm({ ...EMPTY })}><Plus className="size-4" /> New ad</Button>}
        facts={[
          { icon: Megaphone, label: "Running now", value: ads.data && nf(running), on: running > 0 },
          { icon: Eye, label: "Times seen", value: ads.data && nf(views), on: views > 0 },
          { icon: MousePointerClick, label: "Clicks", value: ads.data && nf(clicks), on: clicks > 0 },
          { icon: Percent, label: "Clicks for 100 views", value: ads.data && (views ? ((clicks / views) * 100).toFixed(1) : "0"), on: clicks > 0 },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className={SIDE} aria-label="Pages">
          {PAGES.map((p) => <SideChoice key={p.id} on={page === p.id} icon={p.icon} label={p.label} count={slotsOf(p.id).reduce((n, s) => n + countAt(s.slot), 0)} onClick={() => { setPage(p.id); setSlot(slotsOf(p.id)[0].slot); setForm(null); }} />)}
        </aside>
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[19rem_minmax(0,1fr)]">
          <Panel title={PAGES.find((p) => p.id === page)!.label} note="From top to bottom. Blue places can hold ads.">
            <div className="space-y-1.5 rounded-xl border border-border bg-canvas p-2.5">
              <span aria-hidden className="flex gap-1 px-1 pb-1">{[0, 1, 2].map((n) => <i key={n} className="size-2 rounded-full bg-input" />)}</span>
              {PAGES.find((p) => p.id === page)!.map.map((x) =>
                typeof x === "string" ? <p key={x} className="rounded-lg bg-card px-3.5 py-4 text-center text-[13px] text-muted-foreground">{x}</p> : (
                  <button key={x.slot} type="button" aria-pressed={slot === x.slot} onClick={() => { setSlot(x.slot); setForm(null); }} className={cn("flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border-2 px-3 py-2.5 text-left text-sm font-medium", slot === x.slot ? "border-primary bg-primary text-primary-foreground" : "border-dashed border-primary/50 bg-primary-soft text-primary hover:border-primary")}>
                    {x.label}<span className="text-[13px] tabular-nums">{countAt(x.slot) || <Plus aria-label="Empty" className="size-4" />}</span>
                  </button>
                ),
              )}
            </div>
          </Panel>

          <div className="grid min-w-0 grid-cols-1 gap-4">
            {form && (
              <Panel title={form.id ? "Edit this ad" : "New ad"} note={`It goes here: ${place?.label.toLowerCase()}.`}>
                <form
                  className="grid gap-4"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const { id, ...body } = form;
                    if (await run(() => (id ? api(`/admin/ads/${id}`, { method: "PATCH", body: JSON.stringify(body) }) : api("/admin/ads", { method: "POST", body: JSON.stringify({ ...body, placement: slot }) })), id ? "Ad saved" : body.active ? "Your ad is running" : "Ad saved. It is off for now")) setForm(null);
                  }}
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Row label="Title" wide><Input required autoFocus maxLength={140} value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Prepare a stronger application" className="h-10" /></Row>
                    <Row label="Where it leads" wide><Input type="url" value={form.link_url} onChange={(e) => set({ link_url: e.target.value })} placeholder="https://example.com/apply" className="h-10" /></Row>
                    <Row label="Text" wide><Textarea maxLength={400} value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="One or two short sentences" className="min-h-24" /></Row>
                    <Row label="Phone, if you want calls"><Input type="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} className="h-10" /></Row>
                    <Row label="Email, if you want mail"><Input type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} className="h-10" /></Row>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[13px] font-medium">Picture</p>
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type.startsWith("image/")) void upload(f); }}
                      className="flex flex-wrap items-center gap-4 rounded-xl border-2 border-dashed border-input bg-canvas p-4"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {form.image_url ? <img src={form.image_url} alt="" className="h-20 w-36 rounded-lg object-cover" /> : <span aria-hidden className="grid h-20 w-36 place-items-center rounded-lg bg-card text-primary"><ImageUp className="size-7" strokeWidth={1.5} /></span>}
                      <div className="flex flex-wrap gap-2.5">
                        <Button type="button" variant="outline" disabled={uploading} onClick={() => file.current?.click()}>{uploading ? "Uploading\u2026" : form.image_url ? "Change picture" : "Choose a picture"}</Button>
                        {form.image_url && <Button type="button" variant="ghost" onClick={() => set({ image_url: "" })}>Remove</Button>}
                      </div>
                      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[13px] font-medium">How people see it</p>
                    <div inert className="rounded-xl bg-canvas p-3 sm:p-5"><AdStrip ad={{ ...form, id: "preview", placement: slot, title: form.title || "Your title" }} onClick={() => {}} /></div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
                    <span className="flex items-center gap-3 text-sm font-medium"><Switch on={form.active} label="Show this ad" onChange={(active) => set({ active })} /> {form.active ? "Show it as soon as I save" : "Keep it off for now"}</span>
                    <span className="flex gap-2.5"><Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button type="submit" disabled={busy || uploading || !form.title.trim()}>{busy ? "Saving\u2026" : "Save ad"}</Button></span>
                  </div>
                </form>
              </Panel>
            )}

            {!form && (
              <Panel title={place?.label} note={here.length > 1 ? "These take turns in the same place." : undefined} action={here.length > 0 && <Button onClick={() => setForm({ ...EMPTY })}><Plus className="size-4" /> New ad here</Button>}>
                {ads.isError ? <p className="text-sm">The ads could not be loaded. Refresh the page to try again.</p> : !here.length ? (
                  <>
                    <Nothing icon={Megaphone} title="No ad here yet">People see nothing in this place until you add one.</Nothing>
                    <Button className="mx-auto mt-5" onClick={() => setForm({ ...EMPTY })}><Plus className="size-4" /> New ad here</Button>
                  </>
                ) : (
                  <ul className="space-y-4">
                    {here.map((ad) => (
                      <li key={ad.id} className="rounded-2xl bg-canvas p-3 sm:p-4">
                        <div inert className={cn(!ad.active && "opacity-50 grayscale")}><AdStrip ad={ad} onClick={() => {}} /></div>
                        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 pl-1">
                          <p className="text-sm tabular-nums"><b className="font-semibold">{nf(ad.impressions)}</b> <span className="text-muted-foreground">seen</span></p>
                          <p className="text-sm tabular-nums"><b className="font-semibold">{nf(ad.clicks)}</b> <span className="text-muted-foreground">clicks</span></p>
                          <div className="ml-auto flex items-center gap-2">
                            <span className="text-sm font-medium">{ad.active ? "Running" : "Off"}</span>
                            <Switch on={ad.active} label={`Show ${ad.title}`} onChange={(active) => void run(() => api(`/admin/ads/${ad.id}`, { method: "PATCH", body: JSON.stringify({ active }) }), active ? "The ad is running" : "The ad is off")} />
                            <button type="button" aria-label={`Edit ${ad.title}`} onClick={() => setForm({ id: ad.id, title: ad.title, link_url: ad.link_url ?? "", description: ad.description ?? "", image_url: ad.image_url ?? "", phone: ad.phone ?? "", email: ad.email ?? "", active: ad.active })} className="ml-1 grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="size-4" /></button>
                            <button type="button" aria-label={`Delete ${ad.title}`} onClick={() => setLeaving(ad)} className="grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-4" /></button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            )}
          </div>
        </div>
      </div>
      <ConfirmDialog open={leaving !== null} title="Delete this ad?" body={`"${leaving?.title ?? ""}" and its numbers are gone for good. To keep them, switch the ad off.`} confirmLabel="Delete" onCancel={() => setLeaving(null)} onConfirm={async () => { if (leaving) await run(() => api(`/admin/ads/${leaving.id}`, { method: "DELETE" }), "Ad deleted"); setLeaving(null); }} />
    </div>
  );
}

const Row = ({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) => <label className={cn("block", wide && "sm:col-span-2")}><span className="mb-1.5 block text-[13px] font-medium">{label}</span>{children}</label>;
