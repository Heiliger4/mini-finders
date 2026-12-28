"use client";

import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, BrainCircuit, Plus, Server, Video, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { DocumentsCard, RulesCard, type Doc } from "@/components/dashboard/ai/AiSettings";
import { SIDE, SideChoice, SideLabel } from "@/components/dashboard/kit";
import { useAuth } from "@/components/providers/auth-provider";
import { SelectField } from "@/components/ui/custom-select";
import { TableSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { HomeVideosEditor } from "./HomeVideosEditor";
import { HubGuidesImport } from "./HubGuidesImport";
import { ScraperConnectionEditor } from "./ScraperConnectionEditor";
import { LISTS, SettingList, useLists } from "./SettingLists";
import { NewTracker, TrackerSettings, trackerIcon, useTrackers } from "./TrackerSettings";

type Part = { id: string; label: string; icon: LucideIcon; count?: number };

/** One thing on the page at a time, and all of them by name in the left column. */
export function SystemSettingsAdmin() {
  const { me } = useAuth();
  const trackers = useTrackers();
  const lists = useLists();
  /** The address keeps the choice, so a refresh or a shared link opens the same setting. */
  const part = useSearchParams()?.get("part") ?? "tracker:applications";
  function open(id: string) {
    const q = new URLSearchParams(window.location.search);
    q.set("part", id);
    window.history.replaceState(null, "", `?${q}`);
  }
  const groups: { label: string; parts: Part[] }[] = [
    { label: "Trackers for students", parts: [...(trackers.data?.definitions ?? []).map((t) => ({ id: `tracker:${t.slug}`, label: t.title, icon: trackerIcon(t.slug) })), { id: "new-tracker", label: "New tracker", icon: Plus }] },
    { label: "Lists people choose from", parts: LISTS.map((x) => ({ id: x.id, label: x.title, icon: x.icon, count: lists.data?.[x.id]?.length })) },
    {
      label: "The site",
      parts: [
        { id: "ai", label: "AI advisor", icon: BrainCircuit },
        { id: "videos", label: "Home page videos", icon: Video },
        { id: "hub-guides", label: "Community guides", icon: BookOpenCheck },
        // The scraper connection is the super admin's alone (its API refuses everyone else).
        ...(me?.isSuperAdmin || me?.roles?.includes("super_admin") ? [{ id: "scraper", label: "Scraper", icon: Server }] : []),
      ],
    },
  ];
  const tracker = trackers.data?.definitions.find((t) => `tracker:${t.slug}` === part);
  const list = LISTS.find((x) => x.id === part);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="lg:hidden">
        <span className="mb-1.5 block text-sm font-semibold">Setting</span>
        <SelectField className="h-11 font-medium" value={part} onChange={open} options={groups.flatMap((g) => g.parts.map((x) => ({ value: x.id, label: `${g.label} · ${x.label}` })))} />
      </div>
      <nav className={cn(SIDE, "max-lg:hidden lg:max-h-[calc(100dvh-var(--nav-h)-2.5rem)] lg:overflow-y-auto")} aria-label="Settings">
        {groups.map((g, n) => (
          <div key={g.label} className={n ? "" : "[&>p]:mt-0! [&>p]:border-0! [&>p]:pt-1.5!"}>
            <SideLabel>{g.label}</SideLabel>
            {g.parts.map((x) => <SideChoice key={x.id} on={x.id === part} icon={x.icon} label={x.label} count={x.count} onClick={() => open(x.id)} />)}
          </div>
        ))}
      </nav>
      <div className="min-w-0">
        {part.startsWith("tracker:") && (
          tracker ? <TrackerSettings key={tracker.slug} tracker={tracker} questions={(trackers.data?.sections ?? []).filter((q) => q.tracker_slug === tracker.slug)} onDeleted={() => open("tracker:applications")} />
          : trackers.isError ? <p className="text-sm">The trackers could not be loaded. Refresh the page to try again.</p>
          : trackers.data ? <p className="text-sm">This tracker is gone. Choose another one on the left.</p>
          : <TableSkeleton rows={8} />
        )}
        {part === "new-tracker" && <NewTracker onMade={(slug) => open(`tracker:${slug}`)} />}
        {list && <SettingList key={list.id} list={list} />}
        {part === "ai" && <AiKnowledge />}
        {part === "videos" && <HomeVideosEditor />}
        {part === "hub-guides" && <HubGuidesImport />}
        {part === "scraper" && <ScraperConnectionEditor />}
      </div>
    </div>
  );
}

type Knowledge = { customInstructions?: string; rules?: string[]; documents?: Doc[] };

/** What the site's advisor is told in every chat, with everyone. */
function AiKnowledge() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["ai-knowledge"], queryFn: () => api<Knowledge>("/system-settings/ai-knowledge") });
  if (query.isError) return <p className="text-[15px]">This could not be loaded. Refresh the page to try again.</p>;
  if (!query.data) return <TableSkeleton rows={6} />;
  const rules = query.data.rules?.length ? query.data.rules : (query.data.customInstructions ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
  const data = { rules, documents: query.data.documents ?? [] };
  async function save(body: Record<string, unknown>, done: string) {
    try {
      await api("/admin/system-settings/ai-knowledge", { method: "PATCH", body: JSON.stringify({ ...data, customInstructions: rules.join("\n"), ...body }) });
      await qc.invalidateQueries({ queryKey: ["ai-knowledge"] });
      toast.success(done);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Not saved. Try again.");
      return false;
    }
  }
  return (
    <div className="grid grid-cols-1 items-stretch gap-5 2xl:grid-cols-2">
      <RulesCard data={data} save={save} ideas={["Always link to the scholarship page", "Never promise that someone will win", "Say so when you do not know", "Answer in the language of the question"]} />
      <DocumentsCard data={data} save={save} title="What it knows about Finders" note="Guides and facts it can use with everyone. Do not add anything private." />
    </div>
  );
}
