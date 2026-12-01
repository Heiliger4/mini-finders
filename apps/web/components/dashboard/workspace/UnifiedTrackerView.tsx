import { SelectField, CustomSelect } from "@/components/ui/custom-select";

import { useEffect, useState } from "react";
import { Plus, Briefcase, GraduationCap, Layers, Sparkles, Settings2, Trash2, Pencil, ExternalLink, Calendar, CheckSquare, Upload, Type, Hash, Link2, FileText } from "lucide-react";
import { ApplicationsSection } from "./ApplicationsSection";
import { ProfessorsSection } from "./ProfessorsSection";
import { LinkPreviewCard, type LinkItem } from "./LinkPreviewCard";
import { EssayWritingBoard } from "./EssayWritingBoard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppLoadingState } from "@/components/ui/app-loading-state";
import { cn } from "@/lib/cn";
import { BOARD_CARDS_CLASS, BOARD_COLUMN_CLASS, BOARD_ROW_CLASS } from "@/components/dashboard/board-layout";

export function UnifiedTrackerView({ initialTab = "applications" }: { initialTab?: string }) {
  const { me } = useAuth();
  const isAdmin = me?.roles?.includes("admin");

  const [activeTab, setActiveTab] = useState<string>(initialTab);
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
  const [creatingEntry, setCreatingEntry] = useState(false);

  async function handleCreateEntrySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newEntryTitle.trim()) return;

    setCreatingEntry(true);
    try {
      const res = await api<any>(`/trackers/user/${activeTab}`, {
        method: "POST",
        body: JSON.stringify({ title: newEntryTitle.trim() }),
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

  return (
    <div className="space-y-6">
      {/* Top Header & Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-muted p-1.5 border border-border/80">
          <button
            type="button"
            onClick={() => setActiveTab("applications")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "applications"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Briefcase className="size-3.5" />
            {definitions.find((d) => d.slug === "applications")?.title || "Application Tracker"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("professors")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "professors"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <GraduationCap className="size-3.5" />
            {definitions.find((d) => d.slug === "professors")?.title || "Professor Tracker"}
          </button>

          {definitions
            .filter((d) => d.slug !== "applications" && d.slug !== "professors")
            .map((def) => (
              <button
                key={def.slug}
                type="button"
                onClick={() => setActiveTab(def.slug)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === def.slug
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Layers className="size-3.5" />
                {def.title}
              </button>
            ))}
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === "applications" ? (
        <ApplicationsSection />
      ) : activeTab === "professors" ? (
        <ProfessorsSection />
      ) : (
        /* Custom Dynamic Tracker Renderer */
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-extrabold text-foreground">{currentDefinition?.title}</h2>
              <p className="text-xs text-muted-foreground">
                {currentDefinition?.description || "Custom pipeline and field workspace."}
              </p>
            </div>

            <Button type="button" size="sm" onClick={() => setCreateModalOpen(true)} className="h-9 rounded-xl text-xs font-bold gap-1.5 shadow-sm">
              <Plus className="size-3.5" />
              Add Item
            </Button>
          </div>

          {/* Group By Filter Pills Bar & View Mode Toggle matching Reference Screenshot 1 & 2 */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card/60 border border-border/60 p-2 rounded-2xl backdrop-blur-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-xs font-extrabold">
                Tracked: {userEntries.length}
              </span>

              <div className="h-4 w-px bg-border/60 mx-1 hidden sm:block" />

              {/* Group By Stage Filters */}
              <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-xl border border-border/40 text-xs">
                <span className="text-[10px] font-extrabold text-muted-foreground px-2 uppercase tracking-wider">GROUP BY</span>
                <button
                  type="button"
                  onClick={() => setActiveStageFilter("all")}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    activeStageFilter === "all" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  All
                </button>
                {pipelineStages.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setActiveStageFilter(st.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      activeStageFilter === st.id ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {st.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Board / List View Mode Toggle */}
            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border/80 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode("board")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs transition cursor-pointer ${
                  viewMode === "board" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>Board</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs transition cursor-pointer ${
                  viewMode === "list" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>List</span>
              </button>
            </div>
          </div>

          {/* User Entries View Content */}
          {userEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 p-12 text-center bg-background/30">
              <Layers className="mx-auto size-8 text-primary opacity-50" />
              <h3 className="mt-3 font-display text-sm font-bold text-foreground">No entries yet in {currentDefinition?.title || "this tracker"}</h3>
              <p className="mt-1 text-xs text-muted-foreground">Click "Add Item" to create your first card and fill out configured fields.</p>
              <Button type="button" size="sm" onClick={() => setCreateModalOpen(true)} className="mt-4 rounded-xl text-xs font-bold gap-1.5 shadow-sm">
                <Plus className="size-3.5" />
                Add Item
              </Button>
            </div>
          ) : viewMode === "board" ? (
            /* Board / Kanban View */
            <div className={BOARD_ROW_CLASS}>
              {pipelineStages.map((stage) => {
                const stageEntries = userEntries.filter((e) => (e.stage_id || pipelineStages[0].id) === stage.id);
                if (activeStageFilter !== "all" && activeStageFilter !== stage.id) return null;

                return (
                  <div key={stage.id} className={cn(BOARD_COLUMN_CLASS, "space-y-3 border-border/80")}>
                    <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                      <span className="font-display text-xs font-extrabold uppercase tracking-wider text-foreground">
                        {stage.name}
                      </span>
                      <span className="grid size-5 place-items-center rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                        {stageEntries.length}
                      </span>
                    </div>

                    <div className={cn(BOARD_CARDS_CLASS, "min-h-[100px]")}>
                      {stageEntries.length === 0 ? (
                        <div className="p-4 text-center text-[11px] text-muted-foreground border border-dashed border-border/40 rounded-xl">
                          No items in {stage.name}
                        </div>
                      ) : (
                        stageEntries.map((entry) => (
                          <div
                            key={entry.id}
                            onClick={() => setSelectedEntry(entry)}
                            className="group cursor-pointer rounded-xl border border-border bg-card p-4 shadow-xs transition hover:border-primary/50 hover:shadow-md space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-display text-sm font-bold text-foreground group-hover:text-primary transition leading-snug">
                                {entry.title}
                              </h4>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedEntry(entry);
                                  }}
                                  className="grid size-6 place-items-center rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition cursor-pointer"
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
                                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold border ${
                                        hasVal ? "bg-primary/10 text-primary border-primary/20" : "bg-muted/50 text-muted-foreground border-border/40"
                                      }`}
                                    >
                                      {sec.name}: {hasVal ? "✓" : "—"}
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            {/* Stage Selector Dropdown */}
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground border-t border-border/40 pt-2" onClick={(e) => e.stopPropagation()}>
                              <CustomSelect
                                value={entry.stage_id || pipelineStages[0].id}
                                onChange={(val) => {
                                  handleSaveEntryUpdate(entry.id, { stage_id: val });
                                }}
                                options={pipelineStages.map((st) => ({ value: st.id, label: st.name }))}
                                className="bg-muted/60 text-foreground border border-border/60 text-[10px] font-semibold"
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
                .filter((e) => activeStageFilter === "all" || (e.stage_id || pipelineStages[0].id) === activeStageFilter)
                .map((entry) => (
                  <div
                    key={entry.id}
                    onClick={() => setSelectedEntry(entry)}
                    className="group cursor-pointer rounded-2xl border border-border bg-card p-5 shadow-xs transition hover:border-primary/50 hover:shadow-md space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold text-foreground group-hover:text-primary transition">
                          {entry.title}
                        </h3>
                        <span className="inline-block mt-1 rounded-full bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 text-[10px] font-bold">
                          {pipelineStages.find((st) => st.id === (entry.stage_id || pipelineStages[0].id))?.name || "To Do"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEntry(entry);
                          }}
                          className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition cursor-pointer"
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
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition ${
                                hasVal
                                  ? "bg-primary/10 text-primary border-primary/20"
                                  : "bg-muted/50 text-muted-foreground border-border/40"
                              }`}
                            >
                              {sec.name}: {hasVal ? "Completed" : "Pending"}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground pt-2 border-t border-border/60">
                      <span>{entry.links_json?.length || 0} links</span>
                      <span>•</span>
                      <span>{entry.files_json?.length || 0} files</span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Create New Item Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-[420px] rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader className="pb-2 border-b border-border/60">
            <DialogTitle className="font-display text-lg font-bold text-foreground">
              Add item to {currentDefinition?.title || "Tracker"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateEntrySubmit} className="space-y-4 pt-3">
            <div>
              <label className="text-xs font-semibold text-foreground">Item Title</label>
              <Input
                required
                value={newEntryTitle}
                onChange={(e) => setNewEntryTitle(e.target.value)}
                placeholder="e.g. Harvard University Application"
                className="mt-1 text-xs rounded-xl"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={creatingEntry || !newEntryTitle.trim()} className="rounded-xl font-bold px-5">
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
          className="h-9 text-xs rounded-xl flex-1"
        />
        <Button type="submit" size="sm" disabled={!newItem.trim()} className="h-9 px-3 text-xs font-bold rounded-xl">
          <Plus className="size-3.5" />
          Add
        </Button>
      </form>

      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground italic py-1">No checklist items added yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-card px-3 py-2 text-xs font-medium"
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
  onClose,
  onUpdate,
}: {
  entry: any;
  definition: any;
  sections: any[];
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
      <DialogContent className="max-w-6xl max-h-[85vh] overflow-y-auto rounded-3xl border-border bg-card p-6 shadow-2xl space-y-5">
        <DialogHeader className="border-b border-border/60 pb-3">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-primary border border-primary/20">
              <Sparkles className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-display text-xl font-extrabold text-foreground">{entry.title}</DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {definition?.description || "Fill in dates, requirements, essay draft links, and target details."}
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Dynamic Fields rendered side-by-side as horizontally scrollable tab columns */}
        {/* Dynamic Fields rendered using sub-section tab pills */}
        <div className="pt-2 space-y-4">
          {sections.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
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
                      "rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer select-none",
                      activeSubTab === tabName
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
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
                      <label className="text-xs font-bold text-foreground flex items-center justify-between">
                        <span>
                          {sec.name} {sec.required && <span className="text-amber-400 font-bold">*</span>}
                        </span>
                      </label>
                      {sec.description && <p className="text-[11px] text-muted-foreground">{sec.description}</p>}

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
                        <label className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-background/50 p-3 text-xs font-semibold cursor-pointer select-none">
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
                          className="text-xs rounded-xl"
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
                          className="text-xs rounded-xl"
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
                          className="text-xs rounded-xl"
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
            <h4 className="text-xs font-bold text-foreground">Attached Links & References</h4>
            <LinkPreviewCard
              links={entry.links_json || []}
              onChange={(newLinks) => {
                void onUpdate(entry.id, { links_json: newLinks });
              }}
            />
          </div>

        <div className="flex items-center justify-end gap-2 border-t border-border/60 pt-4">
          <Button variant="outline" size="sm" onClick={onClose} className="rounded-xl px-4 text-xs">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
