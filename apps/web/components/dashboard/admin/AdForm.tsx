"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, ExternalLink, ImageUp, Plus } from "lucide-react";
import { toast } from "sonner";
import { AdBig, AdCard, adHref, AdStrip } from "@/components/ads/Ads";
import { Panel, SIDE, Switch } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Textarea } from "@/components/ui/input";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PAGES, placeOf } from "./AdsSection";

export type AdDraft = { title: string; link_url: string; description: string; image_url: string; phone: string; email: string; active: boolean; placement: string };
const STEPS = [
  { title: "Write the ad", note: "Words, link, picture" },
  { title: "Choose the place", note: "Which page, and where" },
  { title: "Check and save", note: "See it as people will" },
];
/** A page of this site may be written as /guides. */
const asLink = (text: string) => { const t = text.trim(); return !t || t.startsWith("/") || /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`; };
const goodLink = (text: string) => { if (!text || /^\/(?!\/)/.test(text)) return true; try { const u = new URL(text); return /^https?:$/.test(u.protocol) && u.hostname.includes("."); } catch { return false; } };

/** An ad in three short steps, with the real thing below as it is written. */
export function AdForm({ start, step: first = 0, isNew, countAt, onClose, onSave }: { start: AdDraft; step?: number; isNew: boolean; countAt: (slot: string) => number; onClose: () => void; onSave: (body: AdDraft) => Promise<void> }) {
  const [ad, setAd] = useState(start);
  const [step, setStep] = useState(first);
  const [reached, setReached] = useState(isNew ? first : 2);
  const [page, setPage] = useState(placeOf(start.placement)?.page.id ?? "home");
  const [more, setMore] = useState(Boolean(start.phone || start.email));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const set = (next: Partial<AdDraft>) => setAd((x) => ({ ...x, ...next }));
  const place = placeOf(ad.placement);
  const linkOk = goodLink(asLink(ad.link_url));
  const done = [Boolean(ad.title.trim()) && linkOk, Boolean(place), false];
  const ready = done[0] && done[1];
  const changed = JSON.stringify(ad) !== JSON.stringify(start);
  const chosen = PAGES.find((p) => p.id === page)!;

  function go(to: number) {
    // Going back is always free; going on needs the step you are on.
    if (to > 0 && !done[0]) { setStep(0); return setTried(true); }
    if (to > 1 && !done[1]) { setStep(1); return void toast.error("Choose a place first."); }
    setStep(to);
    setReached((n) => Math.max(n, to));
    window.scrollTo({ top: 0 });
  }
  async function save() {
    if (!ready) return go(2);
    setBusy(true);
    await onSave({ ...ad, title: ad.title.trim(), link_url: asLink(ad.link_url) });
    setBusy(false);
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
  const shown = { ...ad, id: "preview", title: ad.title || "Your title", link_url: asLink(ad.link_url) };
  const Look = place?.look === "big" ? AdBig : place?.look === "card" ? AdCard : AdStrip;
  const preview = (
    <Panel title="How people see it" note={place ? `${place.page.label}: ${place.label.toLowerCase()}` : undefined}>
      <div inert className={cn("rounded-xl bg-canvas p-3 sm:p-5", place?.look === "card" && "[&>*]:max-w-sm")}><Look ad={shown} onClick={() => {}} /></div>
    </Panel>
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => (changed ? setAsking(true) : onClose())} className="flex h-10 cursor-pointer items-center gap-2 rounded-lg pr-3 text-sm font-medium text-primary hover:underline"><ArrowLeft className="size-4" /> All ads</button>
        {!isNew && step < 2 && <Button disabled={busy || uploading || !changed} onClick={() => void save()}>{busy ? "Saving\u2026" : "Save changes"}</Button>}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <ol className={SIDE} aria-label="Steps">
          {STEPS.map((s, n) => (
            <li key={s.title} className="max-lg:flex-1">
              <button type="button" aria-current={step === n ? "step" : undefined} onClick={() => go(n)} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left", step === n ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold", step === n ? "bg-primary-foreground text-primary" : done[n] && n <= reached ? "bg-primary-soft text-primary" : "border border-input text-muted-foreground")}>{done[n] && n <= reached && step !== n ? <Check aria-label="Done" className="size-4" /> : n + 1}</span>
                <span><span className="block whitespace-nowrap text-sm font-semibold max-sm:hidden">{s.title}</span><span className={cn("block text-[13px] max-lg:hidden", step === n ? "text-primary-foreground/90" : "text-muted-foreground")}>{s.note}</span></span>
              </button>
            </li>
          ))}
        </ol>

        <div className="grid min-w-0 grid-cols-1 gap-4">
          {step === 0 && (
            <>
              <Panel title={STEPS[0].title}>
                <form className="grid gap-5 xl:grid-cols-2 xl:gap-x-8" onSubmit={(e) => { e.preventDefault(); go(1); }}>
                  <div className="space-y-4">
                    <Row label="Title" error={tried && !ad.title.trim() ? "Give the ad a title." : ""}><Input autoFocus maxLength={140} value={ad.title} onChange={(e) => set({ title: e.target.value })} placeholder="Prepare a stronger application" /></Row>
                    <Row label="Where it leads" error={tried && !linkOk ? "This is not a web address." : ""}><Input inputMode="url" value={ad.link_url} onChange={(e) => set({ link_url: e.target.value })} onBlur={() => set({ link_url: asLink(ad.link_url) })} placeholder="example.com/apply" /></Row>
                    <Row label="Text" hint={`${ad.description.length} of 400`}><Textarea maxLength={400} value={ad.description} onChange={(e) => set({ description: e.target.value })} placeholder="One or two short sentences" /></Row>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="mb-1.5 text-sm font-semibold">Picture</p>
                      <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type.startsWith("image/")) void upload(f); }}
                        className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-input bg-canvas p-4 text-center"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {ad.image_url ? <img src={ad.image_url} alt="" className="h-28 max-w-full rounded-lg object-cover" /> : <><ImageUp aria-hidden className="size-7 text-primary" strokeWidth={1.5} /><p className="text-[13px] text-muted-foreground">Drop a wide picture here, or choose one. You can also leave it out.</p></>}
                        <div className="flex flex-wrap justify-center gap-2.5">
                          <Button type="button" size="sm" variant="outline" disabled={uploading} onClick={() => file.current?.click()}>{uploading ? "Uploading\u2026" : ad.image_url ? "Change picture" : "Choose a picture"}</Button>
                          {ad.image_url && <Button type="button" size="sm" variant="ghost" onClick={() => set({ image_url: "" })}>Remove</Button>}
                        </div>
                        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
                      </div>
                    </div>
                    {more ? (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Row label="Phone"><Input type="tel" value={ad.phone} onChange={(e) => set({ phone: e.target.value })} /></Row>
                        <Row label="Email"><Input type="email" value={ad.email} onChange={(e) => set({ email: e.target.value })} /></Row>
                      </div>
                    ) : <button type="button" onClick={() => setMore(true)} className="flex h-9 cursor-pointer items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"><Plus className="size-4" /> Add a phone number or email</button>}
                  </div>
                  <button type="submit" hidden />
                </form>
              </Panel>
              {preview}
            </>
          )}

          {step === 1 && (
            <Panel title={STEPS[1].title} note="Pick a page, then press a blue place on it.">
              <div className="grid gap-5 md:grid-cols-[13rem_minmax(0,1fr)]">
                <div role="group" aria-label="Page" className="flex gap-1.5 max-md:flex-wrap md:flex-col">
                  {PAGES.map(({ id, label, icon: Icon }) => (
                    <button key={id} type="button" aria-pressed={page === id} onClick={() => setPage(id)} className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm font-medium", page === id ? "border-primary bg-primary-soft text-primary" : "border-transparent hover:bg-muted")}>
                      <Icon className="size-4.5 shrink-0" /> <span className="flex-1">{label}</span> {place?.page.id === id && <Check aria-label="Chosen" className="size-4" />}
                    </button>
                  ))}
                </div>
                <div className="max-w-xl space-y-1.5 rounded-xl border border-border bg-canvas p-3">
                  <span aria-hidden className="flex items-center gap-1 pb-1.5 pl-1">{[0, 1, 2].map((n) => <i key={n} className="size-2 rounded-full bg-input" />)}<span className="ml-2 text-[13px] text-muted-foreground">{chosen.label}</span></span>
                  {chosen.map.map((x) => {
                    if (typeof x === "string") return <p key={x} className="rounded-lg bg-card px-4 py-4 text-center text-[13px] text-muted-foreground">{x}</p>;
                    const on = ad.placement === x.slot;
                    const others = countAt(x.slot);
                    return (
                      <button key={x.slot} type="button" aria-pressed={on} onClick={() => set({ placement: x.slot })} className={cn("flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border-2 px-4 text-left text-sm font-medium", x.look === "big" ? "py-6" : "py-3", on ? "border-primary bg-primary text-primary-foreground" : "border-dashed border-primary/50 bg-primary-soft text-primary hover:border-primary")}>
                        <span>{x.label}<span className={cn("block text-[13px] font-normal", !on && "text-muted-foreground")}>{others ? `Takes turns with ${others} other ${others === 1 ? "ad" : "ads"}` : "Free"}</span></span>
                        {on ? <Check aria-label="Chosen" className="size-5 shrink-0" /> : <Plus aria-hidden className="size-5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Panel>
          )}

          {step === 2 && (
            <>
              {preview}
              <Panel title="Before you save">
                <dl className="divide-y divide-border text-sm">
                  <Fact label="Place" action={<Change onClick={() => go(1)} />}>{place?.page.label}: {place?.label.toLowerCase()}</Fact>
                  <Fact label="Leads to" action={ad.link_url ? <a href={asLink(ad.link_url)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-medium text-primary hover:underline">Try it <ExternalLink className="size-4" /></a> : <Change onClick={() => go(0)} />}>{adHref(shown) === "#" ? "Nowhere yet. People can see it, but a click does nothing." : adHref(shown).replace(/^(https?:\/\/|mailto:|tel:)/, "")}</Fact>
                </dl>
                <label className="mt-4 flex items-center gap-3 rounded-xl bg-canvas p-4 text-sm font-medium"><Switch on={ad.active} label="Show this ad" onChange={(active) => set({ active })} /> {ad.active ? "People see it as soon as you save" : "Saved, but nobody sees it yet"}</label>
              </Panel>
            </>
          )}

          <div className="flex flex-wrap justify-between gap-2.5">
            {step > 0 ? <Button variant="outline" onClick={() => go(step - 1)}><ArrowLeft className="size-4" /> Back</Button> : <span />}
            {step < 2 ? <Button onClick={() => go(step + 1)}>Next: {STEPS[step + 1].title.toLowerCase()} <ArrowRight className="size-4" /></Button> : <Button disabled={busy || uploading} onClick={() => void save()}>{busy ? "Saving\u2026" : isNew ? (ad.active ? "Save and show it" : "Save, keep it off") : "Save changes"}</Button>}
          </div>
        </div>
      </div>
      <ConfirmDialog open={asking} variant="warning" danger={false} title="Leave without saving?" body="What you changed is lost." confirmLabel="Leave" onCancel={() => setAsking(false)} onConfirm={onClose} />
    </div>
  );
}

const Row = ({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) => <label className="block"><span className="mb-1.5 flex justify-between text-sm font-semibold">{label}{hint && <span className="font-normal tabular-nums text-muted-foreground">{hint}</span>}</span>{children}{error && <span role="alert" className="mt-1 block text-[13px] text-destructive">{error}</span>}</label>;
const Fact = ({ label, action, children }: { label: string; action: ReactNode; children: ReactNode }) => <div className="flex items-center gap-4 py-3 first:pt-0"><dt className="w-20 shrink-0 text-muted-foreground">{label}</dt><dd className="min-w-0 flex-1 break-words font-medium">{children}</dd><dd>{action}</dd></div>;
const Change = ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick} className="cursor-pointer font-medium text-primary hover:underline">Change</button>;
