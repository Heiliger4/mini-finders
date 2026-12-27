"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Download, Eye, Inbox, Mail, PenLine, Search, Send, SendHorizontal, Trash2, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Stats, Tabs } from "@/components/studio/page";
import { Nothing, Panel } from "@/components/dashboard/kit";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type Subscriber = { id: string; email: string; created_at: string };
type SubscriberList = { items: Subscriber[]; total: number; lastWeek: number };
type SendResult = { sent: number; failed: number; total: number; error?: string; test: boolean };
type Draft = { subject: string; body: string };
type Campaign = { id: string; subject: string; body: string; is_test: boolean; sent_by_email: string | null; audience: string; recipients: number; sent: number; failed: number; error: string | null; created_at: string };

const day = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dayAndTime = (value: string) => new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const people = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "person" : "people"}`;
const written = (body: string) => Boolean(body.replace(/<(?!img)[^>]*>/gi, "").replace(/&nbsp;/g, " ").trim());
const iconButton = "grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40";

/** Everyone who signed up for scholarship alerts, and the emails they get. */
export function SubscribersSection() {
  const [draft, setDraft] = useState<{ value?: Draft; n: number }>({ n: 0 });
  const list = useQuery({ queryKey: ["newsletter-subscribers", ""], queryFn: () => api<SubscriberList>("/newsletter/subscribers?limit=1000") });
  const campaigns = useQuery({ queryKey: ["newsletter-campaigns"], queryFn: () => api<Campaign[]>("/newsletter/campaigns?limit=200") });
  const real = campaigns.data?.filter((c) => !c.is_test && c.sent > 0);
  const [part, setPart] = useState<"write" | "sent" | "people">("write");
  return (
    <div className="grid grid-cols-1 gap-4">
      <Stats
        facts={[
          { icon: Users, label: "Subscribers", value: list.data && list.data.total.toLocaleString("en-US"), on: Boolean(list.data?.total) },
          { icon: UserPlus, label: "New in 7 days", value: list.data && list.data.lastWeek.toLocaleString("en-US"), on: Boolean(list.data?.lastWeek) },
          { icon: SendHorizontal, label: "Emails sent", value: real && String(real.length), on: Boolean(real?.length) },
          { icon: Mail, label: "Last email", value: real && (real[0] ? day(real[0].created_at) : "None yet"), on: Boolean(real?.length) },
        ]}
      />
      <Tabs label="Newsletter" value={part} onChange={setPart} options={[{ id: "write", label: "Write" }, { id: "sent", label: "Sent emails", count: campaigns.data && real?.length }, { id: "people", label: "Subscribers", count: list.data?.total }]} />
      {/* The email being written stays as it is while the other tabs are open. */}
      <div hidden={part !== "write"}><Compose key={draft.n} draft={draft.value} count={list.data?.total ?? 0} campaigns={campaigns.data} /></div>
      {part === "sent" && <SentEmails rows={campaigns.data} failed={campaigns.isError} onReuse={(value) => { setDraft((d) => ({ value, n: d.n + 1 })); setPart("write"); }} />}
      {part === "people" && <People all={list.data?.items} />}
    </div>
  );
}

function Compose({ count, draft, campaigns }: { count: number; draft?: Draft; campaigns?: Campaign[] }) {
  const qc = useQueryClient();
  const { me } = useAuth();
  const [subject, setSubject] = useState(draft?.subject ?? "");
  const [body, setBody] = useState(draft?.body ?? "");
  const [sampleTo, setSampleTo] = useState("");
  const [sending, setSending] = useState<"test" | "all" | null>(null);
  const [asking, setAsking] = useState(false);
  const steps = [
    { label: "Write a title", done: Boolean(subject.trim()) },
    { label: "Write the email", done: written(body) },
    { label: "Look at a sample in your inbox", done: Boolean(subject.trim() && campaigns?.some((c) => c.is_test && c.sent > 0 && c.subject === subject.trim())) },
  ];
  const complete = steps[0].done && steps[1].done;

  async function send(test: boolean) {
    setSending(test ? "test" : "all");
    try {
      const res = await api<SendResult>("/newsletter/send", { method: "POST", body: JSON.stringify({ subject, body, test, to: test ? sampleTo.trim() || undefined : undefined }) });
      if (res.failed) toast.warning(`Sent ${res.sent} of ${res.total}. ${res.error ?? ""}`.trim());
      else {
        toast.success(test ? `Sample sent to ${sampleTo.trim() || "you"}.` : `Sent to ${people(res.sent)}.`);
        if (!test) { setSubject(""); setBody(""); }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the email");
    }
    setSending(null);
    void qc.invalidateQueries({ queryKey: ["newsletter-campaigns"] });
  }
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_23rem]">
      <Panel icon={PenLine} title="Write an email" note="Each person gets their own copy, with a link to unsubscribe.">
        <Label htmlFor="nl-subject">Title</Label>
        <Input id="nl-subject" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} placeholder="5 fully funded scholarships closing this month" className="mt-1.5 h-10 text-sm" />
        <p className="mb-1.5 mt-5 text-[13px] font-medium">Email</p>
        <RichTextEditor value={body} onChange={setBody} placeholder="Hi there, here are this week's best opportunities" />
        <p className="mt-2 text-[13px] text-muted-foreground">Paste or drag pictures into the text, up to 4 MB each.</p>
      </Panel>
      <Panel title="Before you send" className="xl:sticky xl:top-[calc(var(--nav-h)+1.25rem)] xl:self-start">
        <ol className="space-y-3">
          {steps.map((s, n) => (
            <li key={s.label} className="flex items-center gap-3 text-sm">
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold", s.done ? "bg-emerald text-white dark:text-[#06281b]" : "bg-muted text-muted-foreground")}>{s.done ? <Check className="size-4" strokeWidth={3} /> : n + 1}</span>
              {s.label}{s.done && <span className="sr-only">, done</span>}
            </li>
          ))}
        </ol>
        <div className="mt-6 rounded-xl bg-canvas p-4">
          <Label htmlFor="nl-sample">Send a sample to</Label>
          <Input id="nl-sample" type="email" value={sampleTo} onChange={(e) => setSampleTo(e.target.value)} placeholder={me?.user.email ?? "you@example.com"} className="mt-1.5 h-10" />
          <Button variant="outline" className="mt-2.5 h-10 w-full" disabled={sending !== null || !complete} onClick={() => void send(true)}><Mail className="size-4" /> {sending === "test" ? "Sending\u2026" : "Send sample"}</Button>
        </div>
        <Button className="mt-5 w-full" disabled={sending !== null || !count || !complete} onClick={() => setAsking(true)}><Send className="size-4" /> {sending === "all" ? "Sending\u2026" : count ? `Send to ${people(count)}` : "Nobody to send to yet"}</Button>
      </Panel>
      <ConfirmDialog open={asking} danger={false} title={`Send to ${people(count)}?`} body={`"${subject.trim()}" goes out now. You cannot take it back.`} confirmLabel="Send it" onCancel={() => setAsking(false)} onConfirm={async () => { setAsking(false); await send(false); }} />
    </div>
  );
}

function SentEmails({ rows, failed, onReuse }: { rows?: Campaign[]; failed: boolean; onReuse: (draft: Draft) => void }) {
  const qc = useQueryClient();
  const [samples, setSamples] = useState(true);
  const [opening, setOpening] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [leaving, setLeaving] = useState<Campaign | null>(null);
  const shown = rows?.filter((c) => samples || !c.is_test);

  async function open(c: Campaign) {
    setOpening(c.id);
    try {
      setPreview({ subject: c.subject, html: (await api<{ html: string }>(`/newsletter/campaigns/${c.id}/preview`)).html });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open the email");
    }
    setOpening(null);
  }
  async function remove(c: Campaign) {
    try {
      await api(`/newsletter/campaigns/${c.id}`, { method: "DELETE" });
      qc.setQueryData<Campaign[]>(["newsletter-campaigns"], (all) => all?.filter((r) => r.id !== c.id));
      toast.success("Removed from the list.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove it");
    }
    setLeaving(null);
  }
  return (
    <Panel icon={Inbox} title="Sent emails" action={Boolean(rows?.some((c) => c.is_test)) && <Checkbox label="Show samples" checked={samples} onChange={setSamples} />}>
      {failed ? <p className="text-sm">The sent emails could not be loaded. Refresh the page to try again.</p> : !shown ? <Skeleton className="h-40 w-full rounded-xl" /> : !shown.length ? (
        <Nothing icon={Inbox} title="Nothing sent yet">Your emails appear here, with how many people got them.</Nothing>
      ) : (
        <ul className="-mr-2 max-h-[34rem] space-y-2 overflow-y-auto pr-2">
          {shown.map((c) => (
            <li key={c.id} className="rounded-xl bg-canvas p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{c.subject}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{dayAndTime(c.created_at)}, {c.is_test ? `sample to ${c.audience}` : `${c.sent} of ${c.recipients} sent`}</p>
                </div>
                <span className={cn("shrink-0 rounded-md px-2 py-1 text-[13px] font-medium", c.failed ? "bg-destructive/10 text-destructive" : c.is_test ? "bg-muted text-muted-foreground" : "bg-emerald/12 text-emerald")}>{c.failed ? (c.sent ? `${c.failed} failed` : "Failed") : c.is_test ? "Sample" : "Sent"}</span>
              </div>
              {c.error && <p className="mt-1.5 text-[13px] text-destructive">{c.error}</p>}
              <div className="mt-3 flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={opening === c.id} onClick={() => void open(c)}><Eye className="size-4" /> {opening === c.id ? "Opening\u2026" : "View"}</Button>
                <Button variant="outline" size="sm" onClick={() => onReuse({ subject: c.subject, body: c.body })}><Copy className="size-4" /> Use again</Button>
                <button type="button" aria-label={`Remove ${c.subject} from the list`} onClick={() => setLeaving(c)} className={cn(iconButton, "ml-auto hover:text-destructive")}><Trash2 className="size-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog wide open={preview !== null} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-border px-5 py-2.5">
            <p className="truncate pr-4 font-semibold">{preview?.subject}</p>
            <button type="button" onClick={() => setPreview(null)} aria-label="Close" className={iconButton}><X className="size-5" /></button>
          </div>
          {/* Sandboxed: the email is shown as it is, with no scripts and no access to this page. */}
          <iframe title="Sent email" sandbox="" srcDoc={preview?.html ?? ""} className="block h-[75vh] w-full bg-white" />
        </DialogContent>
      </Dialog>
      <ConfirmDialog open={leaving !== null} title="Remove this email from the list?" body="Only this record goes. The email stays in people's inboxes." confirmLabel="Remove" onCancel={() => setLeaving(null)} onConfirm={async () => { if (leaving) await remove(leaving); }} />
    </Panel>
  );
}

function People({ all }: { all?: Subscriber[] }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [leaving, setLeaving] = useState<Subscriber | null>(null);
  const q = search.trim();
  // The first thousand are already here. The server searches the rest.
  const found = useQuery({ queryKey: ["newsletter-subscribers", q], queryFn: () => api<SubscriberList>(`/newsletter/subscribers?limit=1000&q=${encodeURIComponent(q)}`), enabled: Boolean(q) });
  const items = q ? found.data?.items : all;

  const days = useMemo(() => {
    const count = new Map<string, number>();
    for (const s of all ?? []) count.set(s.created_at.slice(0, 10), (count.get(s.created_at.slice(0, 10)) ?? 0) + 1);
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - (29 - i));
      return { date: d, n: count.get(d.toISOString().slice(0, 10)) ?? 0 };
    });
  }, [all]);
  const most = Math.max(...days.map((d) => d.n));

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(items!.map((s) => s.email).join(", "));
      toast.success(`${items!.length} copied`);
    } catch {
      toast.error("Could not copy. Download the list instead.");
    }
  }
  function download() {
    const csv = [["email", "subscribed_at"], ...items!.map((s) => [s.email, s.created_at])].map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: `finders-subscribers-${new Date().toISOString().slice(0, 10)}.csv` }).click();
    URL.revokeObjectURL(url);
  }
  async function remove(s: Subscriber) {
    try {
      await api(`/newsletter/subscribers/${s.id}`, { method: "DELETE" });
      toast.success(`${s.email} removed`);
      await qc.invalidateQueries({ queryKey: ["newsletter-subscribers"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove them");
    }
    setLeaving(null);
  }
  return (
    <Panel
      icon={Users}
      title="Subscribers"
      action={Boolean(items?.length) && (
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void copyAll()}><Copy className="size-4" /> Copy</Button>
          <Button variant="outline" onClick={download}><Download className="size-4" /> CSV</Button>
        </div>
      )}
    >
      {!all ? <Skeleton className="h-40 w-full rounded-xl" /> : !all.length ? (
        <Nothing icon={UserPlus} title="No subscribers yet">People join from the form on the home page and the small window on other pages.</Nothing>
      ) : (
        <>
          <figure>
            <figcaption className="flex justify-between text-[13px] text-muted-foreground"><span>New people, last 30 days</span>{most > 0 && <span>Best day: {most}</span>}</figcaption>
            <div className="mt-2 flex h-20 items-end gap-1">
              {days.map((d) => <span key={d.date.toISOString()} title={`${d.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}: ${d.n}`} className={cn("min-h-1 flex-1 rounded-t", d.n ? "bg-primary" : "bg-muted")} style={{ height: `${most ? (d.n / most) * 100 : 0}%` }} />)}
            </div>
          </figure>
          <div className="relative mt-5">
            <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search emails" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search emails" className="h-10 pl-10" />
          </div>
          {!items ? <Skeleton className="mt-3 h-24 w-full rounded-xl" /> : !items.length ? <p className="py-8 text-center text-sm text-muted-foreground">Nobody matches that search.</p> : (
            <ul className="-mr-2 mt-3 max-h-[22rem] divide-y divide-border overflow-y-auto pr-2">
              {items.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-[13px] font-semibold uppercase text-primary">{s.email[0]}</span>
                  <a href={`mailto:${s.email}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-primary hover:underline">{s.email}</a>
                  <span className="shrink-0 text-[13px] text-muted-foreground max-sm:hidden">{day(s.created_at)}</span>
                  <button type="button" onClick={() => setLeaving(s)} aria-label={`Remove ${s.email}`} className={cn(iconButton, "hover:text-destructive")}><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <ConfirmDialog open={leaving !== null} title="Remove this subscriber?" body={`${leaving?.email ?? ""} will get no more emails. They can sign up again.`} confirmLabel="Remove" onCancel={() => setLeaving(null)} onConfirm={async () => { if (leaving) await remove(leaving); }} />
    </Panel>
  );
}
