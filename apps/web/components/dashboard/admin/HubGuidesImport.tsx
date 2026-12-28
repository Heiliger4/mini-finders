"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleDashed, ExternalLink, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/skeleton";

type Guide = { slug: string; title: string; category: string; excerpt: string; cover: string; content: string };
type Pack = { community: string; manager_email: string; new: string[]; guides: Guide[] };
type Status = { guides: { slug: string; ours: boolean; updated_at: string }[] };

// Prepared guides that ship with the site. Each file belongs to one community account.
const PACKS = ["/hub-guides/ethio-china.json"];

/** Publishes a community's prepared guides as that community: adds or updates them, never deletes. */
export function HubGuidesImport() {
  return (
    <div className="space-y-5">
      {PACKS.map((url) => <PackCard key={url} url={url} />)}
    </div>
  );
}

function PackCard({ url }: { url: string }) {
  const pack = useQuery({ queryKey: ["hub-pack", url], queryFn: async () => (await fetch(url)).json() as Promise<Pack> });
  const status = useQuery({
    queryKey: ["hub-pack-status", url],
    enabled: Boolean(pack.data),
    queryFn: () => api<Status>("/admin/hub-guides/status", { method: "POST", body: JSON.stringify({ manager_email: pack.data!.manager_email, slugs: pack.data!.guides.map((g) => g.slug) }) }),
  });
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);

  if (pack.isError || status.isError) return <p className="text-sm">{status.error instanceof Error ? status.error.message : "The guides could not be loaded."} Refresh the page to try again.</p>;
  if (!pack.data || !status.data) return <TableSkeleton rows={6} />;

  const p = pack.data;
  const live = new Map(status.data.guides.map((g) => [g.slug, g]));
  const fresh = p.guides.filter((g) => p.new.includes(g.slug));
  const older = p.guides.filter((g) => !p.new.includes(g.slug) && live.get(g.slug)?.ours);
  const published = fresh.filter((g) => live.get(g.slug)?.ours).length;

  async function publish() {
    const jobs = [...fresh.map((g) => ({ g, mode: "full" })), ...older.map((g) => ({ g, mode: "cover" }))];
    setBusy({ done: 0, total: jobs.length });
    let failed = 0;
    for (const [i, { g, mode }] of jobs.entries()) {
      try {
        await api("/admin/hub-guides", { method: "POST", body: JSON.stringify({ manager_email: p.manager_email, mode, guide: g }) });
      } catch (err) {
        failed++;
        toast.error(`${g.title}: ${err instanceof Error ? err.message : "not saved"}`);
      }
      setBusy({ done: i + 1, total: jobs.length });
    }
    setBusy(null);
    await status.refetch();
    if (!failed) toast.success(`${fresh.length} guides published as ${p.community}`);
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{p.community}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {fresh.length} guides ready to publish as this community, {published} already on the site. Publishing adds them or brings them up to date. It also sets the cover photo of the community&apos;s {older.length} other guides. Nothing is deleted.
          </p>
        </div>
        <Button disabled={Boolean(busy)} onClick={() => void publish()}>
          {busy ? <><Loader2 className="size-4 animate-spin" /> Publishing {busy.done} of {busy.total}</> : <><UploadCloud className="size-4" /> {published ? `Update ${fresh.length} guides` : `Publish ${fresh.length} guides`}</>}
        </Button>
      </div>
      <ul className="mt-5 divide-y divide-border rounded-xl border border-border">
        {fresh.map((g) => {
          const on = live.get(g.slug)?.ours;
          return (
            <li key={g.slug} className="flex items-center gap-3 px-4 py-3 text-sm">
              {on ? <CheckCircle2 className="size-4 shrink-0 text-primary" /> : <CircleDashed className="size-4 shrink-0 text-muted-foreground" />}
              <span className="min-w-0 flex-1 truncate font-medium">{g.title}</span>
              {on ? (
                <a href={`/guides/${g.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary hover:underline">Open <ExternalLink className="size-3.5" /></a>
              ) : (
                <span className="shrink-0 text-[13px] text-muted-foreground">Not published</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
