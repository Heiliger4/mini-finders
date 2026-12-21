"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, BrainCircuit, Briefcase, FileText, Globe, GraduationCap, Layers, Pencil, PenLine, Plus, Server, Tag, Trash2, Video, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { DocumentsCard, RulesCard, type Doc } from "@/components/dashboard/ai/AiSettings";
import { SIDE, SideChoice } from "@/components/dashboard/kit";
import { useAuth } from "@/components/providers/auth-provider";
import { AppLoadingState } from "@/components/ui/app-loading-state";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TableSkeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { AdminTrackerConfigModal } from "./AdminTrackerConfigModal";
import { FormBuilder } from "./FormBuilder";
import { HomeVideosEditor } from "./HomeVideosEditor";
import { ScraperConnectionEditor } from "./ScraperConnectionEditor";
import { LISTS, SettingLists } from "./SettingLists";

type PartId = "tracker_config" | "manager_config" | "categories" | "countries" | "fields_of_study" | "ai_knowledge" | "home_videos" | "scraper";
const PARTS: { id: PartId; label: string; note: string; icon: LucideIcon }[] = [
  { id: "tracker_config", label: "Trackers", note: "Steps and fields students fill in", icon: Layers },
  { id: "manager_config", label: "Post forms", note: "What staff fill in to post", icon: PenLine },
  { id: "categories", label: "Categories", note: "Scholarships, guides, contact", icon: Tag },
  { id: "countries", label: "Places", note: "Countries and regions", icon: Globe },
  { id: "fields_of_study", label: "Studies", note: "Levels and subjects", icon: BookOpen },
  { id: "ai_knowledge", label: "AI advisor", note: "Rules and facts for every chat", icon: BrainCircuit },
  { id: "home_videos", label: "Home videos", note: "YouTube on the home page", icon: Video },
  { id: "scraper", label: "Scraper", note: "Servers that collect listings", icon: Server },
];

export function SystemSettingsAdmin() {
  const { me } = useAuth();
  // The scraper connection is the super admin's alone (its API refuses everyone else).
  const parts = PARTS.filter((x) => x.id !== "scraper" || me?.isSuperAdmin || me?.roles?.includes("super_admin"));
  const [part, setPart] = useState<PartId>("tracker_config");
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <nav className={SIDE} aria-label="Settings">
        {parts.map((x) => <SideChoice key={x.id} on={x.id === part} icon={x.icon} label={x.label} note={x.note} onClick={() => setPart(x.id)} />)}
      </nav>
      <div className="min-w-0">
        {part === "tracker_config" && <TrackerConfigAdminEditor />}
        {part === "manager_config" && <ManagerToolAdminEditor />}
        {(part === "categories" || part === "countries" || part === "fields_of_study") && <SettingLists key={part} lists={LISTS[part]} />}
        {part === "ai_knowledge" && <AiKnowledge />}
        {part === "home_videos" && <HomeVideosEditor />}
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

const DEFAULT_FALLBACK_SECTIONS = [
  // Application Tracker
  { id: "def_app_1", tracker_slug: "applications", sub_section: "Basic & Funding", name: "Scholarship / College Program", field_type: "Text", required: true, order: 0 },
  { id: "def_app_2", tracker_slug: "applications", sub_section: "Basic & Funding", name: "Application Status", field_type: "Select / Dropdown", options: ["Interested", "Preparing", "Applied", "Interview", "Accepted", "Rejected"], required: true, is_group_by: true, order: 1 },
  { id: "def_app_3", tracker_slug: "applications", sub_section: "Basic & Funding", name: "Priority Level", field_type: "Select / Dropdown", options: ["low", "medium", "high", "urgent"], required: true, order: 2 },
  { id: "def_app_4", tracker_slug: "applications", sub_section: "Basic & Funding", name: "Grant / Award Amount ($)", field_type: "Number", required: false, order: 3 },
  { id: "def_app_5", tracker_slug: "applications", sub_section: "Timeline & Dates", name: "Application Deadline", field_type: "Date & Time", required: true, order: 4 },
  { id: "def_app_6", tracker_slug: "applications", sub_section: "Timeline & Dates", name: "Applied Date", field_type: "Date & Time", required: false, order: 5 },
  { id: "def_app_7", tracker_slug: "applications", sub_section: "Essay & Google Doc", name: "Essay Status", field_type: "Select / Dropdown", options: ["not_started", "drafting", "under_review", "finalized"], required: false, order: 6 },
  { id: "def_app_8", tracker_slug: "applications", sub_section: "Essay & Google Doc", name: "Essay Topic & Prompt with AI Assistant", field_type: "Essay with AI Assistant", required: false, order: 7 },
  { id: "def_app_9", tracker_slug: "applications", sub_section: "Checklist & Links", name: "Application Requirements Checklist", field_type: "Checklist", options: ["Official Transcript", "CV / Resume", "Test Scores", "Recommendation Letters"], required: false, order: 8 },

  // Professor Tracker
  { id: "def_prof_1", tracker_slug: "professors", sub_section: "Basic Profile", name: "Professor Name", field_type: "Text", required: true, order: 0 },
  { id: "def_prof_2", tracker_slug: "professors", sub_section: "Basic Profile", name: "University / Institution", field_type: "Text", required: false, order: 1 },
  { id: "def_prof_3", tracker_slug: "professors", sub_section: "Basic Profile", name: "Outreach & Contact Status", field_type: "Select / Dropdown", options: ["To Contact", "Contacted", "Waiting", "Collaborating"], required: true, is_group_by: true, order: 2 },
  { id: "def_prof_4", tracker_slug: "professors", sub_section: "Basic Profile", name: "Email Address", field_type: "Text", required: false, order: 3 },
  { id: "def_prof_5", tracker_slug: "professors", sub_section: "Outreach & Research", name: "Research Area & Specialization", field_type: "Text with Counter", required: false, order: 4 },
  { id: "def_prof_6", tracker_slug: "professors", sub_section: "Outreach & Research", name: "Email Draft / Outreach Notes", field_type: "Essay with AI Assistant", required: false, order: 5 },

  // Opportunities Manager Form
  { id: "def_opp_1", tracker_slug: "opportunities", sub_section: "Basic Information", name: "Opportunity Title", field_type: "Text", required: true, order: 0 },
  { id: "def_opp_2", tracker_slug: "opportunities", sub_section: "Basic Information", name: "Provider / Institution", field_type: "Text", required: true, order: 1 },
  { id: "def_opp_3", tracker_slug: "opportunities", sub_section: "Basic Information", name: "Category", field_type: "Select / Dropdown", options: ["Merit-based", "Need-based", "Research", "Fellowship", "STEM"], required: true, order: 2 },
  { id: "def_opp_4", tracker_slug: "opportunities", sub_section: "Funding & Details", name: "Funding Amount ($)", field_type: "Number", required: false, order: 3 },
  { id: "def_opp_5", tracker_slug: "opportunities", sub_section: "Funding & Details", name: "Degree Level", field_type: "Select / Dropdown", options: ["Undergraduate", "Masters", "PhD", "Postdoc"], required: false, order: 4 },
  { id: "def_opp_6", tracker_slug: "opportunities", sub_section: "Links & Content", name: "Official Application Link", field_type: "Link", required: true, order: 5 },
  { id: "def_opp_7", tracker_slug: "opportunities", sub_section: "Links & Content", name: "Full Description & Details", field_type: "Essay with AI Assistant", required: false, order: 6 },

  // Blogs Manager Form
  { id: "def_blog_1", tracker_slug: "blogs", sub_section: "Article Meta", name: "Article Title", field_type: "Text", required: true, order: 0 },
  { id: "def_blog_2", tracker_slug: "blogs", sub_section: "Article Meta", name: "Category", field_type: "Select / Dropdown", options: ["Guide", "Tips", "Scholarships", "Interviews"], required: true, order: 1 },
  { id: "def_blog_3", tracker_slug: "blogs", sub_section: "Cover & Publishing", name: "Publish Immediately on save", field_type: "Checkbox", required: false, order: 2 },
  { id: "def_blog_4", tracker_slug: "blogs", sub_section: "Content & Draft", name: "Article Content & Guide Draft", field_type: "Essay with AI Assistant", required: true, order: 3 },
];

function TrackerConfigAdminEditor() {
  const qc = useQueryClient();
  const [definitions, setDefinitions] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("applications");

  // Modals
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<any | null>(null);
  const [deleteTrackerTarget, setDeleteTrackerTarget] = useState<{ slug: string; title: string } | null>(null);
  const [deleteSectionTarget, setDeleteSectionTarget] = useState<{ id: string; name: string } | null>(null);

  // Push tracker form
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [statusList, setStatusList] = useState<string[]>(["To Do", "In Progress", "Completed"]);
  const [statusInputText, setStatusInputText] = useState("");
  const [pushing, setPushing] = useState(false);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const res = await api<{ definitions: any[]; sections: any[] }>("/trackers/definitions");
      setDefinitions(res.definitions || []);
      setSections(res.sections || []);
    } catch {
      // fallback
    } finally {
      setLoading(false);
    }
  }

  function handleAddStatusItem() {
    const trimmed = statusInputText.trim();
    if (!trimmed) return;
    if (statusList.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      toast.error(`"${trimmed}" status already exists.`);
      return;
    }
    setStatusList([...statusList, trimmed]);
    setStatusInputText("");
  }

  function handleRemoveStatusItem(index: number) {
    setStatusList(statusList.filter((_, i) => i !== index));
  }

  async function handlePushTracker(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setPushing(true);
    try {
      const slug = newTitle.toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-");
      const stagesArr = statusList.map((name) => ({
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        name,
      }));

      await api("/trackers/admin/definitions", {
        method: "POST",
        body: JSON.stringify({
          slug,
          title: newTitle.trim(),
          description: newDesc.trim() || undefined,
          pipeline_stages: stagesArr,
        }),
      });
      toast.success(`Tracker "${newTitle}" created & activated!`);
      setNewTitle("");
      setNewDesc("");
      setStatusList(["To Do", "In Progress", "Completed"]);
      setStatusInputText("");
      setTrackerModalOpen(false);
      await loadData();
    } catch {
      toast.error("Failed to push custom tracker.");
    } finally {
      setPushing(false);
    }
  }

  function handleDeleteTracker(slug: string, title: string) {
    setDeleteTrackerTarget({ slug, title });
  }

  async function handleToggleRequired(sectionId: string, currentVal: boolean, name: string) {
    const nextVal = !currentVal;
    // Optimistic state update
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, required: nextVal } : s)),
    );
    try {
      await api(`/trackers/admin/sections/${sectionId}`, {
        method: "PATCH",
        body: JSON.stringify({ required: nextVal }),
      });
      toast.success(`"${name}" is now ${nextVal ? "required" : "optional"}`);
    } catch {
      toast.error("Failed to update section.");
      await loadData();
    }
  }

  const [selectedSlugForModal, setSelectedSlugForModal] = useState<string>("applications");

  async function handleMoveFieldInTab(slug: string, subSection: string, index: number, direction: "up" | "down") {
    const tabFields = sections
      .filter((s) => s.tracker_slug === slug && (s.sub_section || "General") === subSection)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= tabFields.length) return;

    const updatedTabFields = [...tabFields];
    const temp = updatedTabFields[index];
    updatedTabFields[index] = updatedTabFields[targetIndex];
    updatedTabFields[targetIndex] = temp;

    const itemsToUpdate = updatedTabFields.map((field, i) => ({
      id: field.id,
      order: i,
    }));

    setSections((prev) =>
      prev.map((s) => {
        const match = itemsToUpdate.find((item) => item.id === s.id);
        return match ? { ...s, order: match.order } : s;
      })
    );

    try {
      await api("/trackers/admin/sections/reorder", {
        method: "PATCH",
        body: JSON.stringify({ items: itemsToUpdate }),
      });
      toast.success("Field reordered!");
    } catch {
      toast.error("Failed to reorder field.");
      await loadData();
    }
  }

  function handleDeleteSection(id: string, name: string) {
    setDeleteSectionTarget({ id, name });
  }

  // Modals for Tracker & Tab creation
  const [trackerModalOpen, setTrackerModalOpen] = useState(false);
  const [tabModalOpen, setTabModalOpen] = useState(false);
  const [newTabName, setNewTabName] = useState("");

  // Edit Tracker Modal State
  const [editTrackerModalOpen, setEditTrackerModalOpen] = useState(false);
  const [editingTracker, setEditingTracker] = useState<any | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editStatusList, setEditStatusList] = useState<string[]>([]);
  const [editStatusInputText, setEditStatusInputText] = useState("");
  const [updatingTracker, setUpdatingTracker] = useState(false);

  function handleOpenEditTracker(tracker: any) {
    setEditingTracker(tracker);
    setEditTitle(tracker.title || "");
    setEditDesc(tracker.description || "");
    const stages = Array.isArray(tracker.pipeline_stages)
      ? tracker.pipeline_stages.map((s: any) => (typeof s === "string" ? s : s.name || s.id))
      : ["To Do", "In Progress", "Completed"];
    setEditStatusList(stages);
    setEditStatusInputText("");
    setEditTrackerModalOpen(true);
  }

  function handleAddEditStatusItem() {
    const trimmed = editStatusInputText.trim();
    if (!trimmed) return;
    if (editStatusList.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      toast.error(`"${trimmed}" status already exists.`);
      return;
    }
    setEditStatusList([...editStatusList, trimmed]);
    setEditStatusInputText("");
  }

  function handleRemoveEditStatusItem(index: number) {
    setEditStatusList(editStatusList.filter((_, i) => i !== index));
  }

  async function handleSaveEditTracker(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTracker || !editTitle.trim()) return;
    setUpdatingTracker(true);
    try {
      const stagesArr = editStatusList.map((name) => ({
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        name,
      }));

      await api(`/trackers/admin/definitions/${editingTracker.slug}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDesc.trim(),
          pipeline_stages: stagesArr,
        }),
      });
      toast.success(`Tracker "${editTitle}" updated successfully!`);
      setEditTrackerModalOpen(false);
      await loadData();
      await qc.invalidateQueries({ queryKey: ["tracker-definitions"] });
    } catch {
      toast.error("Failed to update tracker.");
    } finally {
      setUpdatingTracker(false);
    }
  }

  const defaultTrackers = [
    {
      slug: "applications",
      title: "Application Tracker",
      description: "Track scholarship & program applications, funding details, deadlines, and essays.",
      pipeline_stages: ["Interested", "Preparing", "Applied", "Interview", "Accepted", "Rejected"],
    },
    {
      slug: "professors",
      title: "Professor Tracker",
      description: "Manage academic outreach, supervisor contact status, and research notes.",
      pipeline_stages: ["To Contact", "Contacted", "Waiting", "Collaborating"],
    },
  ];

  const allTrackers = (definitions.length > 0 ? definitions : defaultTrackers).filter(
    (d: any) => d.slug !== "opportunities" && d.slug !== "blogs"
  );

  if (loading) {
    return (
      <AppLoadingState
        title="Opening the trackers"
        description="One moment."
      />
    );
  }

  return (
    <div className="space-y-5">
      {allTrackers.map((tracker: any) => {
        const loaded = sections.filter((x) => x.tracker_slug === tracker.slug);
        const fields = (loaded.length > 0 ? loaded : DEFAULT_FALLBACK_SECTIONS.filter((x) => x.tracker_slug === tracker.slug)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        const isCustom = tracker.slug !== "applications" && tracker.slug !== "professors";
        return (
          <FormBuilder
            key={tracker.slug}
            icon={tracker.slug === "applications" ? Briefcase : tracker.slug === "professors" ? GraduationCap : Layers}
            title={tracker.title}
            note={tracker.description}
            stages={(Array.isArray(tracker.pipeline_stages) ? tracker.pipeline_stages : []).map((x: any) => (typeof x === "string" ? x : x.name || x.id))}
            fields={fields}
            actions={<>
              {isCustom && <Button variant="outline" className="text-destructive" onClick={() => handleDeleteTracker(tracker.slug, tracker.title)}><Trash2 className="size-4" /> Delete</Button>}
              <Button variant="outline" onClick={() => handleOpenEditTracker(tracker)}><Pencil className="size-4" /> Edit name and steps</Button>
              <Button variant="outline" onClick={() => { setSelectedSlugForModal(tracker.slug); setTabModalOpen(true); }}><Plus className="size-4" /> New tab</Button>
            </>}
            onAdd={(tab) => { setSelectedSlugForModal(tracker.slug); setEditingSection(tab ? { sub_section: tab } : null); setConfigModalOpen(true); }}
            onEdit={(field) => { setSelectedSlugForModal(tracker.slug); setEditingSection(field); setConfigModalOpen(true); }}
            onDelete={(field) => void handleDeleteSection(field.id, field.name)}
            onMove={(tab, from, way) => void handleMoveFieldInTab(tracker.slug, tab, from, way)}
            onRequired={(field) => void handleToggleRequired(field.id, Boolean(field.required), field.name)}
          />
        );
      })}
      <button type="button" onClick={() => setTrackerModalOpen(true)} className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-input py-7 text-[16px] font-semibold text-primary hover:border-primary hover:bg-primary-soft"><Plus className="size-5" /> New tracker</button>

      {/* Add Tracker Modal */}
      <Dialog open={trackerModalOpen} onOpenChange={setTrackerModalOpen}>
        <DialogContent className="max-w-[420px] max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border-border bg-card p-6 ">
          <DialogHeader className="shrink-0 pb-2 border-b border-border/60">
            <DialogTitle className="font-display text-lg font-semibold text-foreground">
              New tracker
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePushTracker} className="space-y-4 px-3.5 py-3.5 -mx-3.5 flex-1 overflow-y-auto">
            <div>
              <Label className="text-sm font-semibold">Name</Label>
              <Input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Visa Application Tracker"
                className="mt-1 text-sm rounded-xl"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold">Description</Label>
              <Textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="What it is for"
                className="mt-1 text-sm rounded-xl resize-none"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold">Steps, in order</Label>
              <div className="flex items-center gap-2 mt-1.5">
                <Input
                  value={statusInputText}
                  onChange={(e) => setStatusInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddStatusItem();
                    }
                  }}
                  placeholder="For example: Under review"
                  className="text-sm rounded-xl flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddStatusItem}
                  disabled={!statusInputText.trim()}
                  className="text-sm px-3 h-9 shrink-0"
                >
                  <Plus className="size-3.5 mr-1" /> Add
                </Button>
              </div>

              {statusList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {statusList.map((st, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary-border bg-primary-soft px-3 py-1 text-sm font-semibold text-primary shadow-xs"
                    >
                      <span>{st}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveStatusItem(idx)}
                        className="text-primary/70 hover:text-destructive cursor-pointer"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <p className="text-sm text-muted-foreground mt-1.5">
                Each step is one column of the board.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={() => setTrackerModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={pushing || !newTitle.trim()} className="px-5">
                {pushing ? "Creating..." : "Add tracker"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Tab Modal */}
      <Dialog open={tabModalOpen} onOpenChange={setTabModalOpen}>
        <DialogContent className="max-w-[400px] max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border-border bg-card p-6 ">
          <DialogHeader className="shrink-0 pb-2 border-b border-border/60">
            <DialogTitle className="font-display text-lg font-semibold text-foreground">
              New tab
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTabName.trim()) return;
              setEditingSection({ sub_section: newTabName.trim() });
              setNewTabName("");
              setTabModalOpen(false);
              setConfigModalOpen(true);
            }}
            className="space-y-4 px-3.5 py-3.5 -mx-3.5 flex-1 overflow-y-auto"
          >
            <div>
              <Label className="text-sm font-semibold">Name</Label>
              <Input
                required
                value={newTabName}
                onChange={(e) => setNewTabName(e.target.value)}
                placeholder="e.g. Basic & Funding, Timeline & Dates"
                className="mt-1 text-sm rounded-xl"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={() => setTabModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={!newTabName.trim()} className="px-5">
                Next: add a field
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Tracker Modal */}
      <Dialog open={editTrackerModalOpen} onOpenChange={setEditTrackerModalOpen}>
        <DialogContent className="max-w-[480px] max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border-border bg-card p-6 ">
          <DialogHeader className="shrink-0 pb-2 border-b border-border/60">
            <DialogTitle className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
              <Pencil className="size-4 text-primary" />
              <span>Edit name and steps</span>
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleSaveEditTracker(e)} className="space-y-4 px-3.5 py-3.5 -mx-3.5 flex-1 overflow-y-auto">
            <div>
              <Label className="text-sm font-semibold">Name</Label>
              <Input
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="e.g. Application Tracker or Grant Tracker"
                className="mt-1 text-sm rounded-xl"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold">Description</Label>
              <Textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="What it is for"
                className="mt-1 text-sm rounded-xl resize-none"
              />
            </div>
            <div>
              <Label className="text-sm font-semibold">Steps, in order</Label>
              <div className="flex items-center gap-2 mt-1.5">
                <Input
                  value={editStatusInputText}
                  onChange={(e) => setEditStatusInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddEditStatusItem();
                    }
                  }}
                  placeholder="For example: Under review"
                  className="text-sm rounded-xl flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddEditStatusItem}
                  disabled={!editStatusInputText.trim()}
                  className="text-sm px-3 h-9 shrink-0"
                >
                  <Plus className="size-3.5 mr-1" /> Add
                </Button>
              </div>

              {editStatusList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {editStatusList.map((st, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary-border bg-primary-soft px-3 py-1 text-sm font-semibold text-primary shadow-xs"
                    >
                      <span>{st}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveEditStatusItem(idx)}
                        className="text-primary/70 hover:text-destructive cursor-pointer"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <p className="text-sm text-muted-foreground mt-1.5">
                Each step is one column of the board.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditTrackerModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={updatingTracker || !editTitle.trim()} className="px-5">
                {updatingTracker ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AdminTrackerConfigModal
        open={configModalOpen}
        onOpenChange={(open) => {
          setConfigModalOpen(open);
          if (!open) setEditingSection(null);
        }}
        trackerSlug={selectedSlugForModal}
        editSection={editingSection}
        onSectionCreated={loadData}
      />

      {/* CONFIRM DELETE TRACKER DIALOG */}
      <ConfirmDialog
        open={Boolean(deleteTrackerTarget)}
        onOpenChange={(open) => !open && setDeleteTrackerTarget(null)}
        title="Delete this tracker?"
        description={`Are you sure you want to delete the tracker "${deleteTrackerTarget?.title}"? All sections and data in this tracker will be deleted.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={async () => {
          if (!deleteTrackerTarget) return;
          try {
            await api(`/trackers/admin/definitions/${deleteTrackerTarget.slug}`, { method: "DELETE" });
            toast.success(`Tracker "${deleteTrackerTarget.title}" deleted.`);
            setSelectedSlug("applications");
            await loadData();
          } catch {
            toast.error("Failed to delete tracker.");
          } finally {
            setDeleteTrackerTarget(null);
          }
        }}
      />

      {/* CONFIRM DELETE SECTION DIALOG */}
      <ConfirmDialog
        open={Boolean(deleteSectionTarget)}
        onOpenChange={(open) => !open && setDeleteSectionTarget(null)}
        title="Delete this field?"
        description={`Are you sure you want to delete section "${deleteSectionTarget?.name}"?`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={async () => {
          if (!deleteSectionTarget) return;
          try {
            await api(`/trackers/admin/sections/${deleteSectionTarget.id}`, { method: "DELETE" });
            toast.success(`Section "${deleteSectionTarget.name}" deleted.`);
            await loadData();
          } catch {
            toast.error("Failed to delete section.");
          } finally {
            setDeleteSectionTarget(null);
          }
        }}
      />
    </div>
  );
}

function ManagerToolAdminEditor() {
  const qc = useQueryClient();
  const [loading, setLoading] = useState(true);
  const [definitions, setDefinitions] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);

  // Modals
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<any | null>(null);
  const [selectedSlugForModal, setSelectedSlugForModal] = useState<string>("opportunities");
  const [tabModalOpen, setTabModalOpen] = useState(false);
  const [newTabName, setNewTabName] = useState("");
  const [deleteSectionTarget, setDeleteSectionTarget] = useState<{ id: string; name: string } | null>(null);

  async function handleMoveFieldInTab(slug: string, subSection: string, index: number, direction: "up" | "down") {
    const tabFields = sections
      .filter((s) => s.tracker_slug === slug && (s.sub_section || "General") === subSection)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= tabFields.length) return;

    const updatedTabFields = [...tabFields];
    const temp = updatedTabFields[index];
    updatedTabFields[index] = updatedTabFields[targetIndex];
    updatedTabFields[targetIndex] = temp;

    const itemsToUpdate = updatedTabFields.map((field, i) => ({
      id: field.id,
      order: i,
    }));

    setSections((prev) =>
      prev.map((s) => {
        const match = itemsToUpdate.find((item) => item.id === s.id);
        return match ? { ...s, order: match.order } : s;
      })
    );

    try {
      await api("/trackers/admin/sections/reorder", {
        method: "PATCH",
        body: JSON.stringify({ items: itemsToUpdate }),
      });
      toast.success("Field reordered!");
    } catch {
      toast.error("Failed to reorder field.");
      await loadData();
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const res = await api<{ definitions: any[]; sections: any[] }>("/trackers/definitions");
      setDefinitions(res.definitions || []);
      setSections(res.sections || []);
    } catch {
      // fallback
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleRequired(sectionId: string, currentVal: boolean, name: string) {
    const nextVal = !currentVal;
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, required: nextVal } : s)),
    );
    try {
      await api(`/trackers/admin/sections/${sectionId}`, {
        method: "PATCH",
        body: JSON.stringify({ required: nextVal }),
      });
      toast.success(`"${name}" is now ${nextVal ? "required" : "optional"}`);
    } catch {
      toast.error("Failed to update section.");
      await loadData();
    }
  }

  function handleDeleteSection(id: string, name: string) {
    setDeleteSectionTarget({ id, name });
  }

  function handleCreateTab() {
    if (!newTabName.trim()) return;
    setEditingSection({ sub_section: newTabName.trim() });
    setTabModalOpen(false);
    setNewTabName("");
    setConfigModalOpen(true);
  }

  if (loading) {
    return (
      <AppLoadingState
        title="Opening the forms"
        description="One moment."
      />
    );
  }

  const managerSlugs = ["opportunities", "blogs"];
  const managerDefs = definitions.filter((d) => managerSlugs.includes(d.slug));
  const fallbackManagerDefs = [
    {
      slug: "opportunities",
      title: "Post Scholarship Opportunity Form Fields",
      description: "Scholarships & Grants form fields configuration",
      icon: "award",
    },
    {
      slug: "blogs",
      title: "Post Blog / Guide Form Fields",
      description: "Articles, AI guidelines, and tag categories form fields",
      icon: "file-text",
    },
  ];

  const allManagers = managerDefs.length > 0 ? managerDefs : fallbackManagerDefs;

  return (
    <div className="space-y-5">
      {allManagers.map((mgr: any) => {
        const loaded = sections.filter((x) => x.tracker_slug === mgr.slug);
        const fields = (loaded.length > 0 ? loaded : DEFAULT_FALLBACK_SECTIONS.filter((x) => x.tracker_slug === mgr.slug)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        return (
          <FormBuilder
            key={mgr.slug}
            icon={mgr.slug === "blogs" ? FileText : GraduationCap}
            title={mgr.slug === "blogs" ? "Posting a guide" : "Posting a scholarship"}
            note="What communities and staff fill in."
            fields={fields}
            actions={<Button variant="outline" onClick={() => { setSelectedSlugForModal(mgr.slug); setTabModalOpen(true); }}><Plus className="size-4" /> New tab</Button>}
            onAdd={(tab) => { setSelectedSlugForModal(mgr.slug); setEditingSection(tab ? { sub_section: tab } : null); setConfigModalOpen(true); }}
            onEdit={(field) => { setSelectedSlugForModal(mgr.slug); setEditingSection(field); setConfigModalOpen(true); }}
            onDelete={(field) => void handleDeleteSection(field.id, field.name)}
            onMove={(tab, from, way) => void handleMoveFieldInTab(mgr.slug, tab, from, way)}
            onRequired={(field) => void handleToggleRequired(field.id, Boolean(field.required), field.name)}
          />
        );
      })}

      {/* ADD NEW TAB MODAL */}
      <Dialog open={tabModalOpen} onOpenChange={setTabModalOpen}>
        <DialogContent className="max-w-md rounded-3xl border-border bg-card p-6 ">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-semibold text-foreground">New tab</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-sm font-semibold text-foreground mb-1.5 block">Name</Label>
              <Input
                value={newTabName}
                onChange={(e) => setNewTabName(e.target.value)}
                placeholder="e.g. Requirements, General Info, Media..."
                className="h-10 text-sm rounded-xl"
              />
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border/40 pt-4">
              <Button type="button" variant="outline" size="sm" onClick={() => setTabModalOpen(false)} className="rounded-xl text-sm">
                Cancel
              </Button>
              <Button type="button" size="sm" disabled={!newTabName.trim()} onClick={handleCreateTab} className="text-sm px-5">
                Next: add a field
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AdminTrackerConfigModal
        open={configModalOpen}
        onOpenChange={(open) => {
          setConfigModalOpen(open);
          if (!open) setEditingSection(null);
        }}
        trackerSlug={selectedSlugForModal}
        editSection={editingSection}
        onSectionCreated={loadData}
      />

      {/* CONFIRM DELETE SECTION DIALOG */}
      <ConfirmDialog
        open={Boolean(deleteSectionTarget)}
        onOpenChange={(open) => !open && setDeleteSectionTarget(null)}
        title="Delete this field?"
        description={`Are you sure you want to delete field "${deleteSectionTarget?.name}"?`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={async () => {
          if (!deleteSectionTarget) return;
          try {
            await api(`/trackers/admin/sections/${deleteSectionTarget.id}`, { method: "DELETE" });
            toast.success(`Field "${deleteSectionTarget.name}" deleted.`);
            await loadData();
          } catch {
            toast.error("Failed to delete section.");
          } finally {
            setDeleteSectionTarget(null);
          }
        }}
      />
    </div>
  );
}
