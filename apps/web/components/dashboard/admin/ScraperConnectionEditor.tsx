"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, KeyRound, Loader2, PlugZap, Save, Server, Wand2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Panel } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Connection = { url: string; urlFrom: "portal" | "env" | "default"; hasSecret: boolean };
type Check = { ok: boolean; detail?: string };
type TestResult = { url: string; scraper: Check; ollama: Check; crawl4ai: Check; secret: Check };

// 32 random bytes as hex: long enough that it cannot be guessed.
function newSecret() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const FROM_LABEL: Record<Connection["urlFrom"], string> = {
  portal: "Saved here",
  env: "From the server's SCRAPER_URL",
  default: "Default (same machine as the API)",
};

// System settings → Scraper: where the scraper, Ollama and the page fetcher run, and the
// secret the API sends so nobody else can drive the scraper.
export function ScraperConnectionEditor() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["scraper-connection"], queryFn: () => api<Connection>("/admin/scraper-connection") });
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);

  useEffect(() => {
    if (query.data) setUrl(query.data.url);
  }, [query.data]);

  async function save(body: Record<string, unknown>, message: string) {
    setSaving(true);
    try {
      const next = await api<Connection>("/admin/scraper-connection", { method: "PATCH", body: JSON.stringify(body) });
      qc.setQueryData(["scraper-connection"], next);
      void qc.invalidateQueries({ queryKey: ["scrape-sites"] });
      setSecret("");
      toast.success(message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  async function test() {
    setTesting(true);
    setResult(null);
    try {
      setResult(
        await api<TestResult>("/admin/scraper-connection/test", {
          method: "POST",
          body: JSON.stringify({ url: url.trim() || undefined, secret: secret.trim() || undefined }),
        }),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test failed");
    } finally {
      setTesting(false);
    }
  }

  if (query.isLoading) {
    return (
      <div className="grid place-items-center rounded-2xl border border-border/60 bg-card p-10">
        <Loader2 className="size-5 animate-spin text-primary" />
      </div>
    );
  }

  const data = query.data;
  const dirtyUrl = data && url.trim().replace(/\/$/, "") !== data.url;

  return (
    <Panel icon={Server} title="Scraper connection" note="The scraper, Ollama and the page fetcher can run on another computer. Scrape studio uses the address here for every run.">
      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="scraper-url">Scraper address</Label>
          <Input
            id="scraper-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://scraper.yourdomain.com"
            className="h-10 font-mono text-[13px]"
          />
          <p className="text-[13px] leading-relaxed text-muted-foreground">{data ? FROM_LABEL[data.urlFrom] : null}</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="scraper-secret" className="flex items-center gap-2">
            <KeyRound className="size-3.5" /> Connection secret
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="scraper-secret"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder={data?.hasSecret ? "A secret is set. Type a new one to replace it." : "No secret set"}
              className="h-10 font-mono text-[13px]"
              autoComplete="off"
              spellCheck={false}
            />
            <Button type="button" variant="outline" className="h-10 shrink-0" onClick={() => setSecret(newSecret())}>
              <Wand2 className="size-3.5" /> Generate
            </Button>
          </div>
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            The API sends this with every call and the scraper refuses calls without it. The scraper reads it from the same
            database, so saving it here sets it on both sides. It is never shown again after saving.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border/50 pt-4">
          <Button
            type="button"
            disabled={saving || (!dirtyUrl && !secret.trim())}
            onClick={() =>
              void save(
                { ...(dirtyUrl ? { url: url.trim() } : {}), ...(secret.trim() ? { secret: secret.trim() } : {}) },
                "Scraper connection saved",
              )
            }
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save
          </Button>
          <Button type="button" variant="outline" disabled={testing} onClick={() => void test()}>
            {testing ? <Loader2 className="size-3.5 animate-spin" /> : <PlugZap className="size-3.5" />} Test connection
          </Button>
          {data?.urlFrom === "portal" && (
            <Button
              type="button"
              variant="ghost"
              className="text-muted-foreground"
              disabled={saving}
              onClick={() => void save({ url: "" }, "Using the server's default scraper address")}
            >
              Use server default
            </Button>
          )}
          {data?.hasSecret && (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive"
              disabled={saving}
              onClick={() => void save({ clearSecret: true }, "Secret removed")}
            >
              Remove secret
            </Button>
          )}
        </div>

        {result && (
          <ul className="divide-y divide-border/50 rounded-xl border border-border/60">
            {(
              [
                ["Scraper", result.scraper],
                ["Ollama", result.ollama],
                ["Page fetcher (Crawl4AI)", result.crawl4ai],
                ["Secret", result.secret],
              ] as const
            ).map(([label, check]) => (
              <li key={label} className="flex items-start gap-3 px-4 py-3 text-[13px]">
                {check.ok ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald" />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{label}</p>
                  {check.detail && <p className="text-[13px] leading-relaxed text-muted-foreground">{check.detail}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
