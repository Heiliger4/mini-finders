"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Download, ImagePlus, Mail, Search, Send, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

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
function ComposeNewsletter({ subscriberCount }: { subscriberCount: number }) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState<"test" | "all" | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function uploadImage(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api<{ url: string }>("/uploads/image?kind=content", { method: "POST", body: fd });
      setImageUrl(res.url);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload the image");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function send(test: boolean) {
    if (!subject.trim() || !body.trim()) {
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
        body: JSON.stringify({ subject, body, imageUrl, test }),
      });
      if (res.failed) {
        toast.warning(`Sent ${res.sent} of ${res.total}. ${res.error ?? ""}`.trim());
      } else {
        toast.success(test ? "Test email sent to you." : `Sent to ${res.sent} subscriber${res.sent === 1 ? "" : "s"}.`);
        if (!test) {
          setSubject("");
          setBody("");
          setImageUrl(null);
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the email");
    } finally {
      setSending(null);
    }
  }

  return (
    <div className="dash-panel space-y-4 p-5">
      <div>
        <h3 className="font-display text-lg font-bold">Write an email</h3>
        <p className="text-sm text-muted-foreground">
          Every subscriber gets their own copy with an unsubscribe link. Send yourself a test first.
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
        <label htmlFor="nl-body" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Body
        </label>
        <Textarea
          id="nl-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={10}
          placeholder={"Hi there,\n\nHere are this week's best opportunities...\n\nLinks you paste become clickable."}
        />
        <p className="text-xs text-muted-foreground">Leave an empty line between paragraphs. Links you paste become clickable.</p>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Image (optional)</span>
        {imageUrl ? (
          <div className="relative w-full max-w-md overflow-hidden rounded-xl border border-border/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="Email image" className="block h-auto w-full" />
            <button
              type="button"
              onClick={() => setImageUrl(null)}
              aria-label="Remove image"
              className="absolute right-2 top-2 rounded-full bg-background/90 p-1.5 shadow hover:bg-background"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <Button type="button" variant="outline" disabled={uploading} onClick={() => fileInput.current?.click()}>
            <ImagePlus className="mr-2 size-4" /> {uploading ? "Uploading…" : "Add image"}
          </Button>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void uploadImage(file);
          }}
        />
        <p className="text-xs text-muted-foreground">Shown full width above the title. Up to 4MB.</p>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-4 sm:flex-row sm:justify-end">
        <Button variant="outline" disabled={sending !== null || uploading} onClick={() => send(true)}>
          {sending === "test" ? "Sending…" : "Send test to me"}
        </Button>
        <Button disabled={sending !== null || uploading || !subscriberCount} onClick={() => send(false)}>
          <Send className="mr-2 size-4" />
          {sending === "all" ? "Sending…" : `Send to ${subscriberCount} subscriber${subscriberCount === 1 ? "" : "s"}`}
        </Button>
      </div>
    </div>
  );
}

// Everyone who signed up for scholarship alerts (popup or home page form).
export function SubscribersSection() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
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

      <ComposeNewsletter subscriberCount={list.data?.total ?? 0} />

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
