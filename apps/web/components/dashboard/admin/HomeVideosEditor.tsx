"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Row = { id: string; title: string };
type Setting = { mode: "auto" | "custom"; videos: Row[] };

const MAX = 6;

/** Accepts a bare video id or any common YouTube link. */
function videoId(input: string): string | null {
  const text = input.trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  try {
    const url = new URL(text.startsWith("http") ? text : `https://${text}`);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    const id =
      host === "youtu.be"
        ? url.pathname.split("/")[1]
        : host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")
          ? (url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/)?.[1])
          : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// System settings → Videos: which YouTube videos the home page's "Watch before you apply" shows.
export function HomeVideosEditor() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["home-videos"], queryFn: () => api<Setting>("/system-settings/home-videos") });
  const [mode, setMode] = useState<Setting["mode"]>("auto");
  const [videos, setVideos] = useState<Row[]>([]);
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (query.data) {
      setMode(query.data.mode);
      setVideos(query.data.videos);
    }
  }, [query.data]);

  const dirty = query.data && (mode !== query.data.mode || JSON.stringify(videos) !== JSON.stringify(query.data.videos));

  function add() {
    const id = videoId(link);
    if (!id) return toast.error("That is not a YouTube link or video id.");
    if (videos.some((v) => v.id === id)) return toast.error("That video is already in the list.");
    if (videos.length >= MAX) return toast.error(`Pick at most ${MAX} videos.`);
    setVideos([...videos, { id, title: "" }]);
    setLink("");
  }

  function move(i: number, by: -1 | 1) {
    const next = [...videos];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setVideos(next);
  }

  async function save() {
    setSaving(true);
    try {
      const saved = await api<Setting>("/admin/system-settings/home-videos", {
        method: "PATCH",
        body: JSON.stringify({ mode, videos }),
      });
      qc.setQueryData(["home-videos"], saved);
      setMode(saved.mode);
      setVideos(saved.videos);
      toast.success("Saved. The home page picks this up within a minute.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  if (query.isLoading) {
    return (
      <div className="grid place-items-center rounded-2xl border border-border/60 bg-card p-10">
        <Loader2 className="size-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-2xl border border-border/60 bg-card p-5 shadow-sm sm:p-6">
      <div>
        <h3 className="text-base font-semibold">Home page videos</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          The &ldquo;Watch before you apply&rdquo; section. The first video leads when an odd number is shown.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ["auto", "Latest from the channel", "Shows the three newest Grant Quest uploads automatically."],
            ["custom", "Pick my own", "Shows exactly the videos you choose below, in that order."],
          ] as const
        ).map(([value, title, note]) => (
          <label
            key={value}
            className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors ${mode === value ? "border-primary bg-primary-soft" : "border-border hover:bg-muted"}`}
          >
            <input type="radio" name="home-videos-mode" checked={mode === value} onChange={() => setMode(value)} className="mt-1 accent-[hsl(var(--primary))]" />
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">{note}</span>
            </span>
          </label>
        ))}
      </div>

      {mode === "custom" && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="home-video-link">Add a video</Label>
            <div className="mt-1.5 flex gap-2">
              <Input
                id="home-video-link"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
                placeholder="Paste a YouTube link or video id"
              />
              <Button type="button" onClick={add} disabled={!link.trim() || videos.length >= MAX}>
                <Plus className="size-4" /> Add
              </Button>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">Up to {MAX}. Leave a title empty and it is filled in from YouTube when you save.</p>
          </div>

          {videos.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No videos yet. Paste a link above.</p>
          ) : (
            <ul className="space-y-3">
              {videos.map((v, i) => (
                <li key={v.id} className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" className="aspect-video w-full rounded-lg bg-muted object-cover sm:w-40" />
                  <div className="min-w-0 flex-1">
                    <Input
                      value={v.title}
                      onChange={(e) => setVideos(videos.map((x) => (x.id === v.id ? { ...x, title: e.target.value } : x)))}
                      placeholder="Title (filled in from YouTube if empty)"
                      aria-label="Video title"
                    />
                    <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-block text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
                      youtube.com/watch?v={v.id}
                    </a>
                  </div>
                  <div className="flex gap-1 sm:flex-col">
                    <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" disabled={i === videos.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                      <ArrowDown className="size-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => setVideos(videos.filter((x) => x.id !== v.id))} aria-label="Remove video">
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
        {dirty && <span className="text-xs text-amber-600">Unsaved changes</span>}
        <Button type="button" onClick={save} disabled={saving || !dirty}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save changes
        </Button>
      </div>
    </div>
  );
}
