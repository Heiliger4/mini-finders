"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, Mail, Search, Send, Trash2, UserPlus, X } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { useAuth } from "@/components/providers/auth-provider";

type Subscriber = { id: string; email: string; created_at: string };
type SubscriberList = { items: Subscriber[]; total: number; lastWeek: number };

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type SendResult = { sent: number; failed: number; total: number; error?: string; test: boolean };

// Write an email (title, body, optional image) and send it to every subscriber.
type Draft = { subject: string; body: string };

function ComposeNewsletter({ subscriberCount, draft }: { subscriberCount: number; draft?: Draft }) {
  const qc = useQueryClient();
  const [subject, setSubject] = useState(draft?.subject ?? "");
  const [body, setBody] = useState(draft?.body ?? "");
  const [sampleTo, setSampleTo] = useState("");
  const [sending, setSending] = useState<"test" | "all" | null>(null);
  const { me } = useAuth();

  async function send(test: boolean) {
    if (!subject.trim() || !body.replace(/<(?!img)[^>]*>/gi, "").replace(/&nbsp;/g, " ").trim()) {
      toast.error("Add a title and a body first.");
      return;
    }
    if (
      !test &&
      !window.confirm(
        `Send "${subject.trim()}" to all ${subscriberCount} subscriber${subscriberCount === 1 ? "" : "s"}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setSending(test ? "test" : "all");
    try {
      const res = await api<SendResult>("/newsletter/send", {
        method: "POST",
        body: JSON.stringify({ subject, body, test, to: test ? sampleTo.trim() || undefined : undefined }),
      });
      if (res.failed) {
        toast.warning(`Sent ${res.sent} of ${res.total}. ${res.error ?? ""}`.trim());
      } else {
        toast.success(test ? `Sample sent to ${sampleTo.trim() || "you"}.` : `Sent to ${res.sent} subscriber${res.sent === 1 ? "" : "s"}.`);
        if (!test) {
          setSubject("");
          setBody("");
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the email");
    } finally {
      setSending(null);
      void qc.invalidateQueries({ queryKey: ["newsletter-campaigns"] });
    }
  }

  return (
    <div className="dash-panel space-y-4 p-5">
      <div>
        <h3 className="font-display text-lg font-bold">Write an email</h3>
        <p className="text-sm text-muted-foreground">
          Every subscriber gets their own copy with an unsubscribe link. Send a sample first to see how it looks.
        </p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="nl-subject" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Title
        </label>
        <Input
          id="nl-subject"
          value={subject}
          maxLength={200}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="5 fully funded scholarships closing this month"
        />
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Body</span>
        <RichTextEditor
          value={body}
          onChange={setBody}
          placeholder="Hi there, here are this week's best opportunities..."
        />
        <p className="text-xs text-muted-foreground">
          Add pictures anywhere with the Image button, or paste or drag them into the text (up to 4MB each).
        </p>
      </div>

      <div className="space-y-1.5 border-t border-border/60 pt-4">
        <label htmlFor="nl-sample" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Send a sample to
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="nl-sample"
            type="email"
            value={sampleTo}
            onChange={(e) => setSampleTo(e.target.value)}
            placeholder={me?.user.email ?? "you@example.com"}
            className="sm:max-w-sm"
          />
          <Button variant="outline" disabled={sending !== null} onClick={() => send(true)}>
            <Mail className="mr-2 size-4" />
            {sending === "test" ? "Sending…" : "Send sample"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Only this address gets it. Leave empty to send it to yourself.
        </p>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-4 sm:flex-row sm:justify-end">
        <Button disabled={sending !== null || !subscriberCount} onClick={() => send(false)}>
          <Send className="mr-2 size-4" />
          {sending === "all" ? "Sending…" : `Send to ${subscriberCount} subscriber${subscriberCount === 1 ? "" : "s"}`}
        </Button>
      </div>
    </div>
  );
}

type Campaign = {
  id: string;
  subject: string;
  body: string;
  is_test: boolean;
  sent_by_email: string | null;
  audience: string;
  recipients: number;
  sent: number;
  failed: number;
  error: string | null;
  created_at: string;
};

// Every email sent from here, samples included: open one to see it as sent, or reuse it.
function SentEmails({ onReuse }: { onReuse: (draft: Draft) => void }) {
  const qc = useQueryClient();
  const [showSamples, setShowSamples] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const campaigns = useQuery({
    queryKey: ["newsletter-campaigns"],
    queryFn: () => api<Campaign[]>("/newsletter/campaigns?limit=200"),
  });
  const rows = (campaigns.data ?? []).filter((c) => showSamples || !c.is_test);

  async function remove(c: Campaign) {
    if (!window.confirm(`Delete "${c.subject}" from the sent list? This only removes the record; emails already sent stay in people's inboxes.`)) return;
    setDeletingId(c.id);
    try {
      await api(`/newsletter/campaigns/${c.id}`, { method: "DELETE" });
      qc.setQueryData<Campaign[]>(["newsletter-campaigns"], (rows) => rows?.filter((r) => r.id !== c.id));
      toast.success("Deleted from the sent list.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete it");
    } finally {
      setDeletingId(null);
    }
  }

  async function open(c: Campaign) {
    setLoadingId(c.id);
    try {
      const res = await api<{ html: string }>(`/newsletter/campaigns/${c.id}/preview`);
      setPreview({ subject: c.subject, html: res.html });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open the email");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="dash-panel space-y-4 p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-bold">Sent emails</h3>
          <p className="text-sm text-muted-foreground">Everything sent from this page, newest first.</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={showSamples} onChange={(e) => setShowSamples(e.target.checked)} />
          Show samples
        </label>
      </div>

      {campaigns.isLoading ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>
      ) : campaigns.isError ? (
        <p className="py-6 text-center text-sm text-destructive">Could not load sent emails.</p>
      ) : !rows.length ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nothing sent yet.</p>
      ) : (
        <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-semibold">{c.subject}</p>
                  {c.is_test && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                      Sample
                    </span>
                  )}
                  {c.failed > 0 && (
                    <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive">
                      {c.sent ? `${c.failed} failed` : "Failed"}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDate(c.created_at)} · to {c.audience} · {c.sent} of {c.recipients} delivered to Resend
                  {c.sent_by_email ? ` · by ${c.sent_by_email}` : ""}
                </p>
                {c.error && <p className="mt-1 text-xs text-destructive">{c.error}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" disabled={loadingId === c.id} onClick={() => open(c)}>
                  {loadingId === c.id ? "Opening…" : "View"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onReuse({ subject: c.subject, body: c.body });
                    toast.success("Copied into the editor above.");
                  }}
                >
                  Use as draft
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={deletingId === c.id}
                  onClick={() => remove(c)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="mr-1.5 size-3.5" />
                  {deletingId === c.id ? "Deleting…" : "Delete"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog wide open={preview !== null} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="overflow-hidden p-0">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-3">
            <p className="truncate pr-4 font-semibold">{preview?.subject}</p>
            <button
              type="button"
              onClick={() => setPreview(null)}
              aria-label="Close"
              className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
          {/* Sandboxed: the email is shown as-is, with no scripts and no access to this page. */}
          <iframe title="Sent email" sandbox="" srcDoc={preview?.html ?? ""} className="block h-[75vh] w-full bg-white" />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Everyone who signed up for scholarship alerts (popup or home page form).
export function SubscribersSection() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<{ value?: Draft; n: number }>({ n: 0 });
  const q = search.trim();

  const list = useQuery({
    queryKey: ["newsletter-subscribers", q],
    queryFn: () =>
      api<SubscriberList>(`/newsletter/subscribers?limit=1000${q ? `&q=${encodeURIComponent(q)}` : ""}`),
  });

  const items = list.data?.items ?? [];

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(items.map((s) => s.email).join(", "));
      toast.success(`Copied ${items.length} email${items.length === 1 ? "" : "s"}`);
    } catch {
      toast.error("Could not copy. Use Download CSV instead.");
    }
  }

  function downloadCsv() {
    const rows = [["email", "subscribed_at"], ...items.map((s) => [s.email, s.created_at])];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `finders-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function remove(s: Subscriber) {
    if (!window.confirm(`Remove ${s.email} from the list? This cannot be undone.`)) return;
    try {
      await api(`/newsletter/subscribers/${s.id}`, { method: "DELETE" });
      toast.success(`Removed ${s.email}`);
      await qc.invalidateQueries({ queryKey: ["newsletter-subscribers"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove subscriber");
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="dash-panel flex items-center gap-4 p-5">
          <div className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Mail className="size-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Total subscribers</p>
            <p className="font-display text-2xl font-extrabold">{list.data?.total ?? "–"}</p>
          </div>
        </div>
        <div className="dash-panel flex items-center gap-4 p-5">
          <div className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
            <UserPlus className="size-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">New in the last 7 days</p>
            <p className="font-display text-2xl font-extrabold">{list.data?.lastWeek ?? "–"}</p>
          </div>
        </div>
      </div>

      <div id="newsletter-compose">
        <ComposeNewsletter key={draft.n} draft={draft.value} subscriberCount={list.data?.total ?? 0} />
      </div>
      <SentEmails
        onReuse={(value) => {
          setDraft((d) => ({ value, n: d.n + 1 }));
          document.getElementById("newsletter-compose")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      <div className="dash-panel space-y-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search emails"
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={copyAll} disabled={!items.length}>
              <Copy className="mr-2 size-4" /> Copy emails
            </Button>
            <Button variant="outline" onClick={downloadCsv} disabled={!items.length}>
              <Download className="mr-2 size-4" /> Download CSV
            </Button>
          </div>
        </div>

        {list.isLoading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading subscribers…</p>
        ) : list.isError ? (
          <p className="py-10 text-center text-sm text-destructive">
            {list.error instanceof Error ? list.error.message : "Could not load subscribers."}
          </p>
        ) : !items.length ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {q ? "No subscriber matches that search." : "No one has subscribed yet."}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Subscribed</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {items.map((s, i) => (
                  <tr key={s.id} className="border-t border-border/60">
                    <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                    <td className="px-4 py-3 font-medium">
                      <a href={`mailto:${s.email}`} className="hover:text-primary">
                        {s.email}
                      </a>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(s.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => remove(s)}
                        aria-label={`Remove ${s.email}`}
                        className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
