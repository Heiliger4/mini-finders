"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AD_PLACEMENTS } from "@finders/shared";
import { BookOpen, CircleAlert, CircleDot, CirclePause, Copy, Eye, GraduationCap, Home, LayoutDashboard, Megaphone, MousePointerClick, Pencil, Percent, Plus, Search, Trash2, Users, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Band, Chip, Nothing, NothingPage, ON_BLUE, SideChoice, SideLabel, Switch, WithSide } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TableSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { optimizeCoverUrl } from "@/lib/cover";
import type { Ad } from "@/lib/types";
import { AdForm, type AdDraft } from "./AdForm";

export type Placement = (typeof AD_PLACEMENTS)[number]["value"];
type AdRow = Ad & { impressions: number; clicks: number; ctr: number };

/** Each page as it looks from top to bottom: plain names are what is there, and the rest are places for an ad. */
type Slot = { slot: Placement; label: string; /** How the ad is drawn there. */ look: "big" | "strip" | "card" };
export const PAGES: { id: string; label: string; icon: LucideIcon; map: (string | Slot)[] }[] = [
  { id: "home", label: "Home page", icon: Home, map: ["Opening and funds", { slot: "home-hero", label: "Big banner near the top", look: "big" }, "Closing soon, recently added", { slot: "home-after-latest", label: "After the new scholarships", look: "strip" }, "Guides", { slot: "home-after-guides", label: "After the guides", look: "strip" }, "Videos, reviews, questions", { slot: "home-pre-cta", label: "Just before the sign-up", look: "strip" }, "Sign up"] },
  { id: "find", label: "Find scholarships", icon: Search, map: [{ slot: "find-top", label: "Top of the page", look: "strip" }, "Filters and results"] },
  { id: "scholarship", label: "Scholarship page", icon: GraduationCap, map: ["About the scholarship", { slot: "scholarship-detail", label: "In the text", look: "strip" }, "How to apply", { slot: "scholarship-detail-cards", label: "Card beside similar ones", look: "card" }] },
  { id: "guides", label: "Guides", icon: BookOpen, map: [{ slot: "guides-top", label: "Top of all guides", look: "strip" }, "List of guides", { slot: "guide-detail", label: "Inside each guide", look: "strip" }] },
  { id: "creators", label: "Counsellors", icon: Users, map: [{ slot: "creators-top", label: "Top of the page", look: "strip" }, "List of counsellors"] },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, map: ["Numbers and applications", { slot: "dashboard", label: "On everyone's overview", look: "strip" }] },
];
export function placeOf(slot: string) {
  for (const page of PAGES) for (const x of page.map) if (typeof x !== "string" && x.slot === slot) return { ...x, page };
  return null;
}
const EMPTY: AdDraft = { title: "", link_url: "", description: "", image_url: "", phone: "", email: "", active: true, placement: "home-hero" };
const nf = (n: number) => n.toLocaleString("en-US");
const plain = (ad: AdRow): AdDraft => ({ title: ad.title, link_url: ad.link_url ?? "", description: ad.description ?? "", image_url: ad.image_url ?? "", phone: ad.phone ?? "", email: ad.email ?? "", active: ad.active, placement: ad.placement });

export function AdsSection() {
  const qc = useQueryClient();
  const [show, setShow] = useState("all");
  const [form, setForm] = useState<{ id?: string; start: AdDraft; step?: number } | null>(null);
  const [leaving, setLeaving] = useState<AdRow | null>(null);
  const ads = useQuery({ queryKey: ["admin-ads"], queryFn: () => api<AdRow[]>("/admin/ads/analytics") });
  const all = ads.data ?? [];
  const running = all.filter((a) => a.active && placeOf(a.placement));
  const views = all.reduce((n, a) => n + a.impressions, 0);
  const clicks = all.reduce((n, a) => n + a.clicks, 0);
  const match = (id: string) => (id === "all" ? all : id === "on" ? running : id === "off" ? all.filter((a) => !running.includes(a)) : all.filter((a) => placeOf(a.placement)?.page.id === id));
  const here = match(show);
  const page = PAGES.find((p) => p.id === show);

  async function run(work: () => Promise<unknown>, done: string) {
    try {
      await work();
      await Promise.all([qc.invalidateQueries({ queryKey: ["admin-ads"] }), qc.invalidateQueries({ queryKey: ["ads"] })]);
      toast.success(done);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Not saved. Try again.");
      return false;
    }
  }
  /** On a page's own list, a new ad starts with a free place on that page. */
  function start() {
    const slots = (page?.map ?? []).filter((x): x is Slot => typeof x !== "string");
    const free = slots.find((x) => !all.some((a) => a.placement === x.slot)) ?? slots[0];
    setForm({ start: { ...EMPTY, placement: free?.slot ?? EMPTY.placement } });
  }

  if (form)
    return (
      <AdForm
        start={form.start}
        step={form.step}
        isNew={!form.id}
        countAt={(slot) => all.filter((a) => a.placement === slot && a.active && a.id !== form.id).length}
        onClose={() => setForm(null)}
        onSave={async (body) => {
          const ok = await run(() => api(form.id ? `/admin/ads/${form.id}` : "/admin/ads", { method: form.id ? "PATCH" : "POST", body: JSON.stringify(body) }), form.id ? "Ad saved" : body.active ? "Your ad is running" : "Ad saved. It is off for now");
          if (ok) { setForm(null); setShow("all"); }
        }}
      />
    );
  return (
    <div className="grid grid-cols-1 gap-4">
      <Band
        title={!ads.data ? "Your ads" : running.length ? `${nf(running.length)} ${running.length === 1 ? "ad is" : "ads are"} running` : "No ad is running"}
        note="Write it, choose where it shows, and switch it on."
        action={<Button className={ON_BLUE} onClick={start}><Plus className="size-4" /> New ad</Button>}
        facts={[
          { icon: Eye, label: "Times seen", value: ads.data && nf(views), on: views > 0 },
          { icon: MousePointerClick, label: "Clicks", value: ads.data && nf(clicks), on: clicks > 0 },
          { icon: Percent, label: "Clicks for 100 views", value: ads.data && (views ? ((clicks / views) * 100).toFixed(1) : "0"), on: clicks > 0 },
        ]}
      />
      {ads.isError ? <p className="text-sm">The ads could not be loaded. Refresh the page to try again.</p> : !ads.data ? <TableSkeleton rows={5} /> : !all.length ? (
        <NothingPage icon={Megaphone} title="Make your first ad" action={<Button onClick={start}><Plus className="size-4" /> New ad</Button>}>A title and a link are enough. You see how it looks before anyone else does.</NothingPage>
      ) : (
        <WithSide
          label="Which ads"
          side={
            <>
              <SideChoice on={show === "all"} icon={Megaphone} label="All ads" count={all.length} onClick={() => setShow("all")} />
              <SideChoice on={show === "on"} icon={CircleDot} label="Running" count={match("on").length} onClick={() => setShow("on")} />
              <SideChoice on={show === "off"} icon={CirclePause} label="Not running" count={match("off").length} onClick={() => setShow("off")} />
              <SideLabel>On this page</SideLabel>
              {PAGES.map((p) => <SideChoice key={p.id} on={show === p.id} icon={p.icon} label={p.label} count={match(p.id).length} onClick={() => setShow(p.id)} />)}
            </>
          }
        >
          {!here.length ? (
            <div className="dash-panel flex min-h-72 rounded-2xl border border-border bg-card p-3"><Nothing icon={page?.icon ?? Megaphone} title={page ? `No ad on ${page.label.toLowerCase()} yet` : show === "on" ? "No ad is running" : "Every ad is running"} action={page && <Button onClick={start}><Plus className="size-4" /> New ad here</Button>} /></div>
          ) : (
            <ul className="space-y-2.5">
              {here.map((ad) => {
                const place = placeOf(ad.placement);
                return (
                  <li key={ad.id} className="dash-panel rounded-2xl border border-border bg-card p-3 sm:p-4">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                      <button type="button" onClick={() => setForm({ id: ad.id, start: plain(ad) })} className="group flex min-w-0 flex-1 basis-72 cursor-pointer items-center gap-4 text-left">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {ad.image_url ? <img src={optimizeCoverUrl(ad.image_url, 240)} alt="" className={cn("h-16 w-24 shrink-0 rounded-lg bg-muted object-cover", !ad.active && "opacity-50 grayscale")} /> : <span aria-hidden className="grid h-16 w-24 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><Megaphone className="size-6" strokeWidth={1.5} /></span>}
                        <span className="min-w-0">
                          <span className="line-clamp-2 text-[15px] font-semibold leading-snug group-hover:underline">{ad.title}</span>
                          <span className="mt-0.5 block text-[13px] text-muted-foreground">{place ? `${place.page.label}: ${place.label.toLowerCase()}` : "Its place is no longer on the site"}</span>
                        </span>
                      </button>
                      <dl className="flex gap-6 text-sm tabular-nums">
                        {[["Seen", nf(ad.impressions)], ["Clicks", nf(ad.clicks)], ["Per 100", ad.ctr.toFixed(1)]].map(([label, value]) => <div key={label} className="flex min-w-12 flex-col-reverse"><dt className="text-[13px] text-muted-foreground">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
                      </dl>
                      <div className="flex items-center gap-1 max-sm:w-full">
                        {place ? (
                          <span className="mr-2 flex items-center gap-2.5 max-sm:mr-auto"><Switch on={ad.active} label={`Show ${ad.title}`} onChange={(active) => void run(() => api(`/admin/ads/${ad.id}`, { method: "PATCH", body: JSON.stringify({ active }) }), active ? "The ad is running" : "The ad is off")} /><span className="w-16 text-[13px] font-medium">{ad.active ? "Running" : "Off"}</span></span>
                        ) : (
                          <button type="button" onClick={() => setForm({ id: ad.id, start: { ...plain(ad), placement: "" }, step: 1 })} className="mr-2 cursor-pointer max-sm:mr-auto"><Chip tone="wait"><CircleAlert className="size-4" /> Choose a place</Chip></button>
                        )}
                        <Tool label={`Edit ${ad.title}`} icon={Pencil} onClick={() => setForm({ id: ad.id, start: plain(ad) })} />
                        <Tool label={`Copy ${ad.title}`} icon={Copy} onClick={() => setForm({ start: { ...plain(ad), active: true }, step: 1 })} />
                        <Tool label={`Delete ${ad.title}`} icon={Trash2} onClick={() => setLeaving(ad)} danger />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </WithSide>
      )}
      <ConfirmDialog open={leaving !== null} title="Delete this ad?" body={`"${leaving?.title ?? ""}" and its numbers are gone for good. To keep them, switch the ad off.`} confirmLabel="Delete" onCancel={() => setLeaving(null)} onConfirm={async () => { if (leaving) await run(() => api(`/admin/ads/${leaving.id}`, { method: "DELETE" }), "Ad deleted"); setLeaving(null); }} />
    </div>
  );
}

const Tool = ({ label, icon: Icon, onClick, danger }: { label: string; icon: LucideIcon; onClick: () => void; danger?: boolean }) => <button type="button" aria-label={label} title={label.split(" ")[0]} onClick={onClick} className={cn("grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground", danger ? "hover:bg-destructive/10 hover:text-destructive" : "hover:bg-muted hover:text-foreground")}><Icon className="size-4" /></button>;
