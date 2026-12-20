"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import type { VideoItem } from "@finders/shared";
import { api } from "@/lib/api";
import { VideoListEditor } from "@/components/dashboard/VideoListEditor";
import { Button } from "@/components/ui/button";

type Setting = { mode: "auto" | "custom"; videos: VideoItem[] };

const MAX = 6;

// System settings → Videos: which YouTube videos the home page's "Watch before you apply" shows.
export function HomeVideosEditor() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["home-videos"], queryFn: () => api<Setting>("/system-settings/home-videos") });
  const [mode, setMode] = useState<Setting["mode"]>("auto");
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (query.data) {
      setMode(query.data.mode);
      setVideos(query.data.videos);
    }
  }, [query.data]);

  const dirty = query.data && (mode !== query.data.mode || JSON.stringify(videos) !== JSON.stringify(query.data.videos));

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
        <VideoListEditor videos={videos} onChange={setVideos} max={MAX} />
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
