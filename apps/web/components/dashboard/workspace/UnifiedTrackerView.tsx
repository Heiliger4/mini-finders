import { SelectField, CustomSelect } from "@/components/ui/custom-select";

import { useEffect, useState } from "react";
import { Plus, Briefcase, GraduationCap, Layers, Trash2, Pencil } from "lucide-react";
import { ApplicationsSection } from "./ApplicationsSection";
import { ProfessorsSection } from "./ProfessorsSection";
import { LinkPreviewCard, type LinkItem } from "./LinkPreviewCard";
import { EssayWritingBoard } from "./EssayWritingBoard";
import { Nothing, SideChoice, SideLabel, Two, WithSide } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppLoadingState } from "@/components/ui/app-loading-state";
import { cn } from "@/lib/cn";
import { PaidNote, useHelp } from "@/components/plans/PaidHelp";
import { BOARD_CARDS_CLASS, BOARD_COLUMN_CLASS, BOARD_ROW_CLASS } from "@/components/dashboard/board-layout";

export function UnifiedTrackerView({ initialTab = "applications" }: { initialTab?: string }) {
  const { me } = useAuth();
  const isAdmin = me?.roles?.includes("admin");

  const [activeTab, setActiveTab] = useState<string>(initialTab);
  // Each tracker the plan lacks shows a card to upgrade, or is left out when the admin set it to hide.
  const apps = useHelp("applications");
  const profs = useHelp("professors");
  const [definitions, setDefinitions] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [userEntries, setUserEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteEntryId, setDeleteEntryId] = useState<string | null>(null);

  // Active Entry Detail Modal / Form
  const [selectedEntry, setSelectedEntry] = useState<any | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // A hidden tracker opens the next one there is.
  useEffect(() => {
    const other = definitions.find((d) => d.slug !== "applications" && d.slug !== "professors")?.slug;
    const next = activeTab === "applications" && apps.hidden ? (profs.hidden ? other : "professors") : activeTab === "professors" && profs.hidden ? (apps.hidden ? other : "applications") : undefined;
    if (next) setActiveTab(next);
  }, [activeTab, apps.hidden, profs.hidden, definitions]);

  useEffect(() => {
    loadDefinitions();
  }, []);

  useEffect(() => {
    if (activeTab !== "applications" && activeTab !== "professors") {
      loadUserEntries(activeTab);
    }
  }, [activeTab]);

  async function loadDefinitions() {
    setLoading(true);
    try {
      const res = await api<{ definitions: any[]; sections: any[] }>("/trackers/definitions");
      setDefinitions(res.definitions || []);
      setSections(res.sections || []);
    } catch {
      // fallback empty
    } finally {
      setLoading(false);
    }
  }

  async function loadUserEntries(slug: string) {
    try {
      const res = await api<any[]>(`/trackers/user/${slug}`);
      setUserEntries(res || []);
    } catch {
      setUserEntries([]);
    }
  }

  // Create Entry Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newEntryTitle, setNewEntryTitle] = useState("");
  const [newEntryStage, setNewEntryStage] = useState("");
  const [creatingEntry, setCreatingEntry] = useState(false);

  async function handleCreateEntrySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newEntryTitle.trim()) return;

    setCreatingEntry(true);
    try {
      const res = await api<any>(`/trackers/user/${activeTab}`, {
        method: "POST",
        body: JSON.stringify({ title: newEntryTitle.trim(), ...(newEntryStage && { stage_id: newEntryStage }) }),
      });
      toast.success(`Created "${newEntryTitle}" card!`);
      setNewEntryTitle("");
      setCreateModalOpen(false);
      await loadUserEntries(activeTab);
      // Automatically open the new entry in the drawer
      setSelectedEntry(res);
    } catch {
      toast.error("Failed to create entry.");
    } finally {
      setCreatingEntry(false);
    }
  }

  async function handleDeleteEntry(id: string) {
    setDeleteEntryId(id);
  }

  async function handleSaveEntryUpdate(id: string, updatedFields: any) {
    try {
      const res = await api(`/trackers/user/entry/${id}`, {
        method: "PATCH",
        body: JSON.stringify(updatedFields),
      });
      setSelectedEntry(res);
      await loadUserEntries(activeTab);
    } catch {
      toast.error("Failed to update entry.");
    }
  }

  // Cards ticked in List view, to move to a step together.
  // The ticks belong to one tracker, so opening another starts with none.
  const [ticks, setTicks] = useState<{ tab: string; ids: string[] }>({ tab: "", ids: [] });
  const picked = ticks.tab === activeTab ? ticks.ids : [];
  const setPicked = (next: string[] | ((now: string[]) => string[])) =>
    setTicks((t) => {
      const now = t.tab === activeTab ? t.ids : [];
      return { tab: activeTab, ids: typeof next === "function" ? next(now) : next };
    });
  const [moving, setMoving] = useState(false);

  async function moveTo(stageId: string) {
    if (!picked.length || !stageId) return;
    setMoving(true);
    try {
      const res = await api<{ moved: number }>(`/trackers/user/${activeTab}/move`, { method: "POST", body: JSON.stringify({ ids: picked, stage_id: stageId }) });
      toast.success(`Moved ${res.moved} ${res.moved === 1 ? "card" : "cards"} to ${pipelineStages.find((x) => x.id === stageId)?.name}.`);
      setPicked([]);
      await loadUserEntries(activeTab);
    } catch {
      toast.error("Could not move the cards.");
    } finally {
      setMoving(false);
    }
  }

  // View state for custom trackers
  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const [activeStageFilter, setActiveStageFilter] = useState<string>("all");

  const currentDefinition = definitions.find((d) => d.slug === activeTab);
  const currentSections = sections
    .filter((s) => s.tracker_slug === activeTab)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const groupByField = currentSections.find((s) => s.is_group_by);
  const pipelineStages: Array<{ id: string; name: string }> =
    groupByField && Array.isArray(groupByField.options) && groupByField.options.length > 0
      ? groupByField.options.map((opt: any) =>
          typeof opt === "string"
            ? { id: opt.toLowerCase().replace(/[^a-z0-9]+/g, "_"), name: opt }
            : opt
        )
      : currentDefinition?.pipeline_stages && Array.isArray(currentDefinition.pipeline_stages) && currentDefinition.pipeline_stages.length > 0
      ? currentDefinition.pipeline_stages.map((st: any) => (typeof st === "string" ? { id: st.toLowerCase().replace(/[^a-z0-9]+/g, "_"), name: st } : st))
      : [
          { id: "todo", name: "To Do" },
          { id: "in_progress", name: "In Progress" },
          { id: "completed", name: "Completed" },
        ];
  // A card whose step this tracker does not have sits on the first step, as the server files it.
  const stageOf = (e: { stage_id?: string | null }): string => (pipelineStages.find((st) => st.id === e.stage_id) ?? pipelineStages[0]).id;

  const known = (slug: string, fallback: string) => definitions.find((d) => d.slug === slug)?.title || fallback;
  const nav = (
    <>
      {!apps.hidden && <SideChoice on={activeTab === "applications"} icon={Briefcase} label={known("applications", "Applications")} onClick={() => setActiveTab("applications")} />}
      {!profs.hidden && <SideChoice on={activeTab === "professors"} icon={GraduationCap} label={known("professors", "Professors")} onClick={() => setActiveTab("professors")} />}
      {definitions.filter((d) => d.slug !== "applications" && d.slug !== "professors").map((d) => <SideChoice key={d.slug} on={activeTab === d.slug} icon={Layers} label={d.title} onClick={() => setActiveTab(d.slug)} />)}
    </>
  );
  const lockedTracker = (name: string) => <WithSide label="Trackers" side={nav}><PaidNote name={name} /></WithSide>;
  if (activeTab === "applications") return apps.ready && !apps.allowed ? lockedTracker("The application tracker") : <ApplicationsSection nav={nav} />;
  if (activeTab === "professors") return profs.ready && !profs.allowed ? lockedTracker("The professor tracker") : <ProfessorsSection nav={nav} />;

  return (
    <div>
      <WithSide
          label="Trackers"
          side={
            <>
              {nav}
              <SideLabel>Step</SideLabel>
              {[{ id: "all", name: "All steps" }, ...pipelineStages].map((st) => <SideChoice key={st.id} on={activeStageFilter === st.id} label={st.name} count={userEntries.filter((e) => st.id === "all" || stageOf(e) === st.id).length} onClick={() => setActiveStageFilter(st.id)} />)}
              {viewMode === "list" && picked.length > 0 && (
                <>
                  <SideLabel>Move {picked.length} selected</SideLabel>
                  {pipelineStages.map((st) => <SideChoice key={st.id} on={false} label={`To ${st.name}`} onClick={() => !moving && void moveTo(st.id)} />)}
                  <SideChoice on={false} label="Clear selection" onClick={() => setPicked([])} />
                </>
              )}
            </>
          }
        >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">{currentDefinition?.title}</h2>
              <p className="text-[13px] text-muted-foreground">{currentDefinition?.description}</p>
            </div>
            <div className="flex gap-2.5">
              <Two value={viewMode} onChange={setViewMode} options={[["board", "Board"], ["list", "List"]]} />
              <Button type="button" onClick={() => { setNewEntryStage(activeStageFilter !== "all" ? activeStageFilter : ""); setCreateModalOpen(true); }}><Plus className="size-4" /> Add</Button>
            </div>
          </div>

          {/* User Entries View Content */}
          {userEntries.length === 0 ? (
            <div className="dash-panel flex min-h-72 rounded-2xl border border-border bg-card p-3"><Nothing icon={Layers} title="Nothing here yet" action={<Button type="button" onClick={() => setCreateModalOpen(true)}><Plus className="size-4" /> Add the first one</Button>} /></div>
          ) : viewMode === "board" ? (
            /* Board / Kanban View */
            <div className={BOARD_ROW_CLASS}>
              {pipelineStages.map((stage) => {
                const stageEntries = userEntries.filter((e) => stageOf(e) === stage.id);
                if (activeStageFilter !== "all" && activeStageFilter !== stage.id) return null;

                return (
                  <div key={stage.id} className={cn(BOARD_COLUMN_CLASS, "space-y-3 border-border/80")}>
                    <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                      <span className="text-[13px] font-semibold text-foreground">
                        {stage.name}
                      </span>
                      <span className="grid size-5 place-items-center rounded-full bg-primary-soft text-primary text-xs font-semibold">
                        {stageEntries.length}
                      </span>
                    </div>

                    <div className={cn(BOARD_CARDS_CLASS, "min-h-[100px]")}>
                      {stageEntries.length === 0 ? (
                        <div className="p-4 text-center text-xs text-muted-foreground border border-dashed border-border/40 rounded-xl">
                          No items in {stage.name}
                        </div>
                      ) : (
                        stageEntries.map((entry) => (
                          <div
                            key={entry.id}
                            onClick={() => setSelectedEntry(entry)}
                            className="group cursor-pointer rounded-xl border border-border bg-card p-4 transition hover:border-primary/50 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition leading-snug">
                                {entry.title}
                              </h4>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedEntry(entry);
                                  }}
                                  className="grid size-6 place-items-center rounded-lg text-muted-foreground hover:bg-primary-soft hover:text-primary transition cursor-pointer"
                                  title="Edit Item"
                                >
                                  <Pencil className="size-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteEntry(entry.id);
                                  }}
                                  className="grid size-6 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition cursor-pointer"
                                  title="Delete Item"
                                >
                                  <Trash2 className="size-3" />
                                </button>
                              </div>
                            </div>

                            {/* Configured Section Field Summary Pills */}
                            {currentSections.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {currentSections.slice(0, 3).map((sec) => {
                                  const val = entry.custom_fields_data?.[sec.id];
                                  const hasVal = Boolean(val && (typeof val === "string" ? val.trim() : true));
                                  return (
                                    <span
                                      key={sec.id}
                                      className={`rounded-full px-2 py-0.5 text-xs font-semibold border ${
                                        hasVal ? "bg-primary-soft text-primary border-primary-border" : "bg-muted/50 text-muted-foreground border-border/40"
                                      }`}
                                    >
                                      {sec.name}: {hasVal ? "✓" : "—"}
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            {/* Stage Selector Dropdown */}
                            <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/40 pt-2" onClick={(e) => e.stopPropagation()}>
                              <CustomSelect
                                value={stageOf(entry)}
                                onChange={(val) => {
                                  handleSaveEntryUpdate(entry.id, { stage_id: val });
                                }}
                                options={pipelineStages.map((st) => ({ value: st.id, label: st.name }))}
                                className="bg-muted/60 text-foreground border border-border/60 text-xs font-semibold"
                              />
                              <span>{entry.links_json?.length || 0} links</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {userEntries
                .filter((e) => activeStageFilter === "all" || stageOf(e) === activeStageFilter)
                .map((entry) => (
                  <div
                    key={entry.id}
                    onClick={() => setSelectedEntry(entry)}
                    className="group cursor-pointer rounded-2xl border border-border bg-card p-5 transition hover:border-primary/50 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        aria-label={`Select ${entry.title}`}
                        checked={picked.includes(entry.id)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setPicked((now) => (e.target.checked ? [...now, entry.id] : now.filter((x) => x !== entry.id)))}
                        className="mt-1 size-4 shrink-0 cursor-pointer rounded accent-primary"
                      />
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition">
                          {entry.title}
                        </h3>
                        <span className="inline-block mt-1 rounded-full bg-primary-soft text-primary px-2.5 py-0.5 text-xs font-semibold">
                          {pipelineStages.find((st) => st.id === stageOf(entry))?.name}
                        </span>
                      </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEntry(entry);
                          }}
                          className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-primary-soft hover:text-primary transition cursor-pointer"
                          title="Edit Item"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteEntry(entry.id);
                          }}
                          className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition cursor-pointer"
                          title="Delete Item"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Configured Section Field Summary Pills */}
                    {currentSections.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {currentSections.map((sec) => {
                          const val = entry.custom_fields_data?.[sec.id];
                          const hasVal = Boolean(val && (typeof val === "string" ? val.trim() : true));
                          return (
                            <span
                              key={sec.id}
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border transition ${
                                hasVal
                                  ? "bg-primary-soft text-primary border-primary-border"
                                  : "bg-muted/50 text-muted-foreground border-border/40"
                              }`}
                            >
                              {sec.name}: {hasVal ? "Completed" : "Pending"}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground pt-2 border-t border-border/60">
                      <span>{entry.links_json?.length || 0} links</span>
                      <span>•</span>
                      <span>{entry.files_json?.length || 0} files</span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
        </WithSide>

      {/* Create New Item Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-[420px] rounded-2xl border-border bg-card p-6 ">
          <DialogHeader className="pb-2 border-b border-border/60">
            <DialogTitle className="text-lg font-semibold text-foreground">
              Add item to {currentDefinition?.title || "Tracker"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateEntrySubmit} className="space-y-4 pt-3">
            <div>
              <label className="text-[13px] font-semibold text-foreground">Item Title</label>
              <Input
                required
                value={newEntryTitle}
                onChange={(e) => setNewEntryTitle(e.target.value)}
                placeholder="e.g. Harvard University Application"
                className="mt-1 text-[13px] rounded-xl"
              />
            </div>
            <div>
              <label className="text-[13px] font-semibold text-foreground">Step</label>
              <SelectField
                value={newEntryStage || (activeStageFilter !== "all" ? activeStageFilter : pipelineStages[0].id)}
                onChange={setNewEntryStage}
                options={pipelineStages.map((st) => ({ value: st.id, label: st.name }))}
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={creatingEntry || !newEntryTitle.trim()} className="px-5">
                {creatingEntry ? "Creating..." : "Create Item"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Entry Detail Drawer / Modal for Custom Sections */}
      {selectedEntry && (
        <EntryDetailModal
          entry={selectedEntry}
          definition={currentDefinition}
          sections={currentSections}
          steps={pipelineStages}
          stage={stageOf(selectedEntry)}
          onClose={() => setSelectedEntry(null)}
          onUpdate={handleSaveEntryUpdate}
        />
      )}

      {/* CONFIRM DELETE ENTRY DIALOG */}
      <ConfirmDialog
        open={Boolean(deleteEntryId)}
        onOpenChange={(open) => !open && setDeleteEntryId(null)}
        title="Delete Entry"
        description="Are you sure you want to delete this entry? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={async () => {
          if (!deleteEntryId) return;
          try {
            await api(`/trackers/user/entry/${deleteEntryId}`, { method: "DELETE" });
            toast.success("Entry deleted.");
            await loadUserEntries(activeTab);
            if (selectedEntry?.id === deleteEntryId) setSelectedEntry(null);
          } catch {
            toast.error("Failed to delete entry.");
          } finally {
            setDeleteEntryId(null);
          }
        }}
      />
    </div>
  );
}

function ChecklistField({
  value,
  onChange,
}: {
  value: Array<{ id: string; label: string; done: boolean }>;
  onChange: (items: Array<{ id: string; label: string; done: boolean }>) => void;
}) {
  const [newItem, setNewItem] = useState("");
  const items = Array.isArray(value) ? value : [];

  function addItem() {
    if (!newItem.trim()) return;
    const next = [...items, { id: `item_${Date.now()}`, label: newItem.trim(), done: false }];
    onChange(next);
    setNewItem("");
  }

  function toggleItem(id: string) {
    const next = items.map((i) => (i.id === id ? { ...i, done: !i.done } : i));
    onChange(next);
  }

  function removeItem(id: string) {
    const next = items.filter((i) => i.id !== id);
    onChange(next);
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border/80 bg-background/50 p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addItem();
        }}
        className="flex items-center gap-2"
      >
        <Input
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Add checklist item..."
          className="h-9 text-[13px] rounded-xl flex-1"
        />
        <Button type="submit" size="sm" disabled={!newItem.trim()} className="h-9 px-3 text-[13px]">
          <Plus className="size-3.5" />
          Add
        </Button>
      </form>

      {items.length === 0 ? (
        <p className="text-[13px] text-muted-foreground italic py-1">No checklist items added yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-card px-3 py-2 text-[13px] font-medium"
            >
              <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => toggleItem(item.id)}
                  className="size-4 rounded-md border-primary text-primary focus:ring-primary accent-primary"
                />
                <span className={item.done ? "line-through text-muted-foreground" : "text-foreground font-semibold"}>
                  {item.label}
                </span>
              </label>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="text-muted-foreground hover:text-destructive transition-colors p-1"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EntryDetailModal({
  entry,
  definition,
  sections,
  steps,
  stage,
  onClose,
  onUpdate,
}: {
  entry: any;
  definition: any;
  sections: any[];
  steps: Array<{ id: string; name: string }>;
  stage: string;
  onClose: () => void;
  onUpdate: (id: string, updatedFields: any) => Promise<void>;
}) {
  const subSectionNames = Array.from(new Set(sections.map((s) => s.sub_section || "General")));
  const [activeSubTab, setActiveSubTab] = useState<string>(subSectionNames[0] || "General");

  useEffect(() => {
    if (subSectionNames.length > 0 && !subSectionNames.includes(activeSubTab)) {
      setActiveSubTab(subSectionNames[0]);
    }
  }, [sections]);

  const activeFields = sections.filter((s) => (s.sub_section || "General") === activeSubTab);

  return (
    <Dialog open={Boolean(entry)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-6xl max-h-[85vh] overflow-y-auto rounded-2xl border-border bg-card p-6 space-y-5">
        <DialogHeader className="border-b border-border/60 pb-3">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-2xl bg-primary-soft text-primary">
              <Layers className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold text-foreground">{entry.title}</DialogTitle>
              <p className="text-[13px] text-muted-foreground mt-0.5">
                {definition?.description || "Fill in dates, requirements, essay draft links, and target details."}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="max-w-xs space-y-1.5">
          <label className="text-[13px] font-semibold text-foreground">Step</label>
          <SelectField value={stage} onChange={(to) => void onUpdate(entry.id, { stage_id: to })} options={steps.map((st) => ({ value: st.id, label: st.name }))} />
        </div>

        {/* Dynamic Fields rendered side-by-side as horizontally scrollable tab columns */}
        {/* Dynamic Fields rendered using sub-section tab pills */}
        <div className="pt-2 space-y-4">
          {sections.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">
              No fields configured for this tracker yet. Go to System settings &rarr; Tracker to configure sub-sections and fields.
            </div>
          ) : (
            <>
              {/* Sub-section Tab Buttons Row */}
              <div className="flex flex-wrap items-center gap-2 border-b border-border/40 pb-3">
                {subSectionNames.map((tabName) => (
                  <button
                    key={tabName}
                    type="button"
                    onClick={() => setActiveSubTab(tabName)}
                    className={cn(
                      "rounded-xl px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer select-none",
                      activeSubTab === tabName
                        ? "bg-primary text-primary-foreground "
                        : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/40",
                    )}
                  >
                    {tabName}
                  </button>
                ))}
              </div>

              {/* Fields for active sub-section tab */}
              <div className="space-y-4 pt-1">
                {activeFields.map((sec) => {
                  const val = entry.custom_fields_data?.[sec.id];

                  return (
                    <div key={sec.id} className="space-y-1.5">
                      <label className="text-[13px] font-semibold text-foreground flex items-center justify-between">
                        <span>
                          {sec.name} {sec.required && <span className="text-amber-400 font-semibold">*</span>}
                        </span>
                      </label>
                      {sec.description && <p className="text-xs text-muted-foreground">{sec.description}</p>}

                      {sec.field_type === "Select / Dropdown" ? (
                        <SelectField
                          value={val || (Array.isArray(sec.options) ? sec.options[0] : "")}
                          onChange={(selectedVal) => {
                            const updated = {
                              ...entry.custom_fields_data,
                              [sec.id]: selectedVal,
                            };
                            void onUpdate(entry.id, { custom_fields_data: updated });
                          }}
                          options={(Array.isArray(sec.options) ? sec.options : []).map((opt: string) => ({
                            value: opt,
                            label: opt,
                          }))}
                        />
                      ) : sec.field_type === "Checkbox" ? (
                        <label className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-background/50 p-3 text-[13px] font-semibold cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) => {
                              const updated = {
                                ...entry.custom_fields_data,
                                [sec.id]: e.target.checked,
                              };
                              void onUpdate(entry.id, { custom_fields_data: updated });
                            }}
                            className="size-4 rounded accent-primary cursor-pointer"
                          />
                          <span>{sec.placeholder || "Fee Waived / Completed"}</span>
                        </label>
                      ) : sec.field_type === "Text with Counter" ? (
                        <EssayWritingBoard
                          value={val || ""}
                          onChange={(text) => {
                            const updated = {
                              ...entry.custom_fields_data,
                              [sec.id]: text,
                            };
                            void onUpdate(entry.id, { custom_fields_data: updated });
                          }}
                          hasAiAssistant={false}
                          placeholder={sec.placeholder || `Write content for ${sec.name}...`}
                        />
                      ) : sec.field_type === "Essay with AI Assistant" ? (
                        <EssayWritingBoard
                          value={val || ""}
                          onChange={(text) => {
                            const updated = {
                              ...entry.custom_fields_data,
                              [sec.id]: text,
                            };
                            void onUpdate(entry.id, { custom_fields_data: updated });
                          }}
                          hasAiAssistant={true}
                          rules={entry.essay_side_rules || ""}
                          onRulesChange={(rulesStr) => {
                            void onUpdate(entry.id, { essay_side_rules: rulesStr });
                          }}
                          placeholder={sec.placeholder || `Draft essay for ${sec.name}...`}
                        />
                      ) : sec.field_type === "Link" ? (
                        <LinkPreviewCard
                          links={entry.links_json || []}
                          onChange={(newLinks) => {
                            void onUpdate(entry.id, { links_json: newLinks });
                          }}
                        />
                      ) : sec.field_type === "Date & Time" ? (
                        <Input
                          type="date"
                          value={val || ""}
                          onChange={(e) => {
                            const updated = {
                              ...entry.custom_fields_data,
                              [sec.id]: e.target.value,
                            };
                            void onUpdate(entry.id, { custom_fields_data: updated });
                          }}
                          className="text-[13px] rounded-xl"
                        />
                      ) : sec.field_type === "Number" ? (
                        <Input
                          type="text"
                          value={val || ""}
                          onChange={(e) => {
                            const updated = {
                              ...entry.custom_fields_data,
                              [sec.id]: e.target.value,
                            };
                            void onUpdate(entry.id, { custom_fields_data: updated });
                          }}
                          placeholder={sec.placeholder || "e.g. 50000"}
                          className="text-[13px] rounded-xl"
                        />
                      ) : sec.field_type === "Checklist" ? (
                        <ChecklistField
                          value={val || []}
                          onChange={(newList) => {
                            const updated = {
                              ...entry.custom_fields_data,
                              [sec.id]: newList,
                            };
                            void onUpdate(entry.id, { custom_fields_data: updated });
                          }}
                        />
                      ) : (
                        <Input
                          value={val || ""}
                          onChange={(e) => {
                            const updated = {
                              ...entry.custom_fields_data,
                              [sec.id]: e.target.value,
                            };
                            void onUpdate(entry.id, { custom_fields_data: updated });
                          }}
                          placeholder={sec.placeholder || `Enter ${sec.name}...`}
                          className="text-[13px] rounded-xl"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

          {/* Attached Links section */}
          <div className="space-y-2 pt-3 border-t border-border/60">
            <h4 className="text-[13px] font-semibold text-foreground">Attached Links & References</h4>
            <LinkPreviewCard
              links={entry.links_json || []}
              onChange={(newLinks) => {
                void onUpdate(entry.id, { links_json: newLinks });
              }}
            />
          </div>

        <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-4">
          <Button variant="outline" size="sm" onClick={onClose} className="px-4 text-[13px]">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
