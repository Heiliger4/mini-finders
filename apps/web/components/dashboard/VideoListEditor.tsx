"use client";

import { useId, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { parseYoutubeId, type VideoItem } from "@finders/shared";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

/** Paste YouTube links, then order, name and (for guides) describe the videos. */
export function VideoListEditor({ videos, onChange, max, notes = false }: { videos: VideoItem[]; onChange: (videos: VideoItem[]) => void; max: number; notes?: boolean }) {
  const [text, setText] = useState("");
  const field = useId();

  // One link or many: anything between spaces, commas or new lines.
  function add() {
    const next = [...videos];
    const bad: string[] = [];
    for (const part of text.split(/[\s,]+/).filter(Boolean)) {
      const id = parseYoutubeId(part);
      if (!id) bad.push(part);
      else if (!next.some((v) => v.id === id)) next.push({ id, title: "" });
    }
    if (next.length > max) return toast.error(`Add at most ${max} videos.`);
    onChange(next);
    setText(bad.join(" "));
    if (bad.length) toast.error(bad.length === 1 ? "That is not a YouTube link." : `${bad.length} of these are not YouTube links.`);
  }
  const edit = (id: string, patch: Partial<VideoItem>) => onChange(videos.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  function move(i: number, by: -1 | 1) {
    const next = [...videos];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor={field}>Add videos</Label>
        <div className="mt-1.5 flex gap-2">
          <Input id={field} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} placeholder="Paste one or more YouTube links" />
          <Button type="button" onClick={add} disabled={!text.trim()}>
            <Plus className="size-4" /> Add
          </Button>
        </div>
        <p className="mt-1.5 text-[13px] text-muted-foreground">Up to {max}. Leave a title empty and it is filled in from YouTube when you save.</p>
      </div>
      {videos.length > 0 && (
        <ul className="space-y-3">
          {videos.map((v, i) => (
            <li key={v.id} className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center">
              <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" aria-label="Open on YouTube" className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" className="aspect-video w-full rounded-lg bg-muted object-cover sm:w-40" />
              </a>
              <div className="min-w-0 flex-1 space-y-2">
                <Input value={v.title} maxLength={200} onChange={(e) => edit(v.id, { title: e.target.value })} placeholder="Title (filled in from YouTube if empty)" aria-label="Video title" />
                {notes && <Input value={v.note ?? ""} maxLength={300} onChange={(e) => edit(v.id, { note: e.target.value })} placeholder="Note, for example: in Amharic, 2025 round (optional)" aria-label="Note about the video" />}
              </div>
              <div className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                  <ArrowUp className="size-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" disabled={i === videos.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                  <ArrowDown className="size-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" onClick={() => onChange(videos.filter((x) => x.id !== v.id))} aria-label="Remove video">
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
