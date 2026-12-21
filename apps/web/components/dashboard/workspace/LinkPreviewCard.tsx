"use client";

import { useState, useEffect } from "react";
import { ExternalLink, Link2, Trash2, Globe, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export type LinkItem = {
  id: string;
  url: string;
  label?: string;
  title?: string;
  domain?: string;
  favicon?: string | null;
};

export function LinkPreviewCard({
  links,
  onChange,
}: {
  links: LinkItem[];
  onChange: (links: LinkItem[]) => void;
}) {
  const [urlInput, setUrlInput] = useState("");
  const [labelInput, setLabelInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function addLink() {
    if (!urlInput.trim()) return;
    setLoading(true);
    try {
      const res = await api<{
        url: string;
        domain: string;
        title: string;
        description: string;
        favicon: string | null;
      }>("/trackers/link-preview", {
        method: "POST",
        body: JSON.stringify({ url: urlInput }),
      });

      const newLink: LinkItem = {
        id: crypto.randomUUID(),
        url: res.url || urlInput,
        label: labelInput.trim() || undefined,
        title: res.title || res.domain || urlInput,
        domain: res.domain || urlInput,
        favicon: res.favicon,
      };

      onChange([...links, newLink]);
      setUrlInput("");
      setLabelInput("");
    } catch {
      const fallbackLink: LinkItem = {
        id: crypto.randomUUID(),
        url: urlInput,
        label: labelInput.trim() || undefined,
        title: urlInput,
        domain: urlInput,
      };
      onChange([...links, fallbackLink]);
      setUrlInput("");
      setLabelInput("");
    } finally {
      setLoading(false);
    }
  }

  function removeLink(id: string) {
    onChange(links.filter((l) => l.id !== id));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          placeholder="https://example.com/document"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          className="flex-1 text-[13px]"
        />
        <Input
          placeholder="Label (optional, e.g. Portal Link)"
          value={labelInput}
          onChange={(e) => setLabelInput(e.target.value)}
          className="w-full sm:w-44 text-[13px]"
        />
        <Button
          type="button"
          onClick={() => void addLink()}
          disabled={loading || !urlInput.trim()}
          size="sm"
          className="h-9 px-4 text-[13px] shrink-0"
        >
          {loading ? <Loader2 className="size-3.5 animate-spin" /> : <Link2 className="size-3.5 mr-1" />}
          Add Link
        </Button>
      </div>

      {links.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {links.map((link) => (
            <div
              key={link.id}
              className="group relative flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3 transition hover:border-primary-border hover:bg-muted/30"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-muted/60 text-muted-foreground">
                  {link.favicon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img loading="lazy" decoding="async" src={link.favicon} alt="" className="size-4 rounded-sm" />
                  ) : (
                    <Globe className="size-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-foreground">
                    {link.label || link.title || link.domain}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{link.domain || link.url}</p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex size-7 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition"
                  title="Open Link"
                >
                  <ExternalLink className="size-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => removeLink(link.id)}
                  className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition"
                  title="Remove Link"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
