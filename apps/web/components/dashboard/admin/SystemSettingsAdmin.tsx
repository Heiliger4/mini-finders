"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Plus,
  Search,
  Trash2,
  RotateCcw,
  Save,
  Check,
  Globe,
  BookOpen,
  Briefcase,
  Tag,
  GraduationCap,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  BrainCircuit,
  FileText,
  Upload,
  FilePlus,
  X,
  Bot,
  MessageCircle,
  Layers,
  Pencil,
  MoreVertical,
  ShieldCheck,
  ChevronUp,
  ChevronDown,
  Server,
} from "lucide-react";
import { TableSkeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppLoadingState } from "@/components/ui/app-loading-state";
import { AdminTrackerConfigModal } from "./AdminTrackerConfigModal";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/components/providers/auth-provider";
import { ScraperConnectionEditor } from "./ScraperConnectionEditor";

export type SettingKey =
  | "tracker_config"
  | "manager_config"
  | "categories"
  | "countries"
  | "fields_of_study"
  | "ai_knowledge"
  | "scraper";

const SETTING_CONFIG: Array<{
  id: SettingKey;
  label: string;
  icon: React.ElementType;
  description: string;
}> = [
  {
    id: "tracker_config",
    label: "Tracker",
    icon: Layers,
    description: "Configure dynamic tracker definitions, pipeline stages, group-by options, and section fields.",
  },
  {
    id: "manager_config",
    label: "Manager",
    icon: ShieldCheck,
    description: "Configure form fields, categories, study levels, and AI guidelines for Manager tools.",
  },
  {
    id: "categories",
    label: "Categories",
    icon: Tag,
    description: "Configure all category taxonomies: scholarship categories, blog categories, contact topics, and post categories.",
  },
  {
    id: "countries",
    label: "Countries",
    icon: Globe,
    description: "Configured countries and target geographic regions.",
  },
  {
    id: "fields_of_study",
    label: "Academics",
    icon: BookOpen,
    description: "Academic fields of study and degree levels.",
  },
  {
    id: "ai_knowledge",
    label: "AI",
    icon: BrainCircuit,
    description: "Upload platform guides, knowledge base files, and system directives for AI.",
  },
  {
    id: "scraper",
    label: "Scraper",
    icon: Server,
    description: "Where the scraper, Ollama and the page fetcher run, and the secret that protects them.",
  },
];

export function SystemSettingsAdmin() {
  const qc = useQueryClient();
  const { me } = useAuth();
  // The scraper connection is the super admin's alone (its API refuses everyone else).
  const tabs = SETTING_CONFIG.filter((tab) => tab.id !== "scraper" || me?.isSuperAdmin || me?.roles?.includes("super_admin"));
  const [activeKey, setActiveKey] = useState<SettingKey>("tracker_config");
  const [search, setSearch] = useState("");
  const [newItem, setNewItem] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Local state map per key to avoid tab switching flickering
  const [customMap, setCustomMap] = useState<Partial<Record<SettingKey, string[]>>>({});

  const query = useQuery({
    queryKey: ["system-settings"],
    queryFn: () => api<Record<SettingKey, string[]>>("/system-settings"),
  });

  const trackerDefinitionsQuery = useQuery({
    queryKey: ["tracker-definitions-count"],
    queryFn: () => api<{ definitions: any[]; sections: any[] }>("/trackers/definitions"),
  });

  const aiKnowledgeQuery = useQuery({
    queryKey: ["ai-knowledge"],
    queryFn: () => api<{ customInstructions?: string; rules?: string[]; documents?: AiDoc[] }>("/system-settings/ai-knowledge"),
  });

  const currentConfig = SETTING_CONFIG.find((c) => c.id === activeKey)!;

  // Derived items array computed synchronously - ZERO FLICKER!
  const items = customMap[activeKey] ?? query.data?.[activeKey] ?? [];

  function addItem() {
    const trimmed = newItem.trim();
    if (!trimmed) return;
    if (items.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      toast.error(`"${trimmed}" is already in the list.`);
      return;
    }
    setCustomMap((prev) => ({
      ...prev,
      [activeKey]: [trimmed, ...items],
    }));
    setNewItem("");
    toast.success(`Added "${trimmed}". Click "Save changes" to persist.`);
  }

  function removeItem(index: number) {
    setCustomMap((prev) => ({
      ...prev,
      [activeKey]: items.filter((_, i) => i !== index),
    }));
  }

  async function handleSave() {
    try {
      setSaving(true);
      await api(`/admin/system-settings/${activeKey}`, {
        method: "PATCH",
        body: JSON.stringify({ items }),
      });
      setCustomMap((prev) => {
        const next = { ...prev };
        delete next[activeKey];
        return next;
      });
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      toast.success(`Saved ${items.length} ${currentConfig.label.toLowerCase()} settings!`);
    } catch {
      toast.error("Failed to save system settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    try {
      setSaving(true);
      const res = await api<string[]>(`/admin/system-settings/${activeKey}/reset`, {
        method: "POST",
      });
      setCustomMap((prev) => {
        const next = { ...prev };
        delete next[activeKey];
        return next;
      });
      setConfirmReset(false);
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      toast.success(`Reset ${currentConfig.label} to default system settings.`);
    } catch {
      toast.error("Failed to reset setting.");
    } finally {
      setSaving(false);
    }
  }

  const filteredItems = items.filter((item) =>
    item.toLowerCase().includes(search.trim().toLowerCase())
  );

  const isDirty =
    query.data &&
    JSON.stringify(query.data[activeKey] ?? []) !== JSON.stringify(items);

  if (query.isLoading) return <TableSkeleton rows={8} />;

  return (
    <div className="space-y-6">
      {/* ── Sub-navigation Header Bar ── */}
      <div className="flex flex-col gap-5 border-b border-border/40 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-2">
              <SlidersHorizontal className="size-3.5" />
              <span>CATALOGUE CONFIGURATION</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">System settings</h2>
            <p className="text-sm text-muted-foreground">
              Configure global dropdown options, AI knowledge base, and dynamic tracker section builder.
            </p>
          </div>
        </div>

        {/* Tab Navigation Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto rounded-2xl border border-border/60 bg-card/60 p-2 backdrop-blur-md shadow-sm no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeKey;
            const tabItems = customMap[tab.id] ?? query.data?.[tab.id] ?? [];
            let count = tabItems.length;
            if (tab.id === "tracker_config") {
              const defs = trackerDefinitionsQuery.data?.definitions?.filter((d: any) => d.slug !== "opportunities" && d.slug !== "blogs");
              count = defs && defs.length > 0 ? defs.length : 2;
            } else if (tab.id === "manager_config") {
              const mgrDefs = trackerDefinitionsQuery.data?.definitions?.filter((d: any) => d.slug === "opportunities" || d.slug === "blogs");
              count = mgrDefs && mgrDefs.length > 0 ? mgrDefs.length : 2;
            } else if (tab.id === "categories") {
              count = 4; // 4 Major Category Taxonomy Cards (Scholarships, Blogs, Contact Topics, Funding Type)
            } else if (tab.id === "countries") {
              count = 2; // 2 Major Location Cards (Countries, Target Geographic Regions)
            } else if (tab.id === "fields_of_study") {
              count = 2; // 2 Major Academic Cards (Fields of Study, Degree Levels)
            } else if (tab.id === "ai_knowledge") {
              count = 2; // 2 Major AI System Cards (System Directives & Knowledge Documents)
            } else if (tab.id === "scraper") {
              count = 1;
            }
            const tabDirty =
              query.data &&
              JSON.stringify(query.data[tab.id] ?? []) !== JSON.stringify(tabItems);

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveKey(tab.id);
                  setSearch("");
                  setNewItem("");
                }}
                className={`relative flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-200 cursor-pointer active:scale-95 ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-[1.02]"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-foreground"
                }`}
              >
                <Icon className={`size-4 ${isActive ? "text-primary-foreground" : "text-primary/70"}`} />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  {count}
                </span>
                {tabDirty && (
                  <span className="size-2 rounded-full bg-amber-400 absolute -top-0.5 -right-0.5 animate-ping" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Settings Card */}
      {activeKey === "tracker_config" ? (
        <TrackerConfigAdminEditor />
      ) : activeKey === "manager_config" ? (
        <ManagerToolAdminEditor />
      ) : activeKey === "categories" ? (
        <GroupedCategoriesAdminEditor />
      ) : activeKey === "countries" ? (
        <GroupedLocationsAdminEditor />
      ) : activeKey === "fields_of_study" ? (
        <GroupedAcademicsAdminEditor />
      ) : activeKey === "ai_knowledge" ? (
        <AiKnowledgeBaseEditor />
      ) : activeKey === "scraper" ? (
        <ScraperConnectionEditor />
      ) : null}
    </div>
  );
}

type AiDoc = {
  id: string;
  name: string;
  content: string;
  createdAt: string;
};

function AiKnowledgeBaseEditor() {
  const qc = useQueryClient();
  const [rules, setRules] = useState<string[]>([]);
  const [newRule, setNewRule] = useState("");
  const [documents, setDocuments] = useState<AiDoc[]>([]);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [newDocContent, setNewDocContent] = useState("");

  const query = useQuery({
    queryKey: ["ai-knowledge"],
    queryFn: () => api<{ customInstructions: string; rules?: string[]; documents: AiDoc[] }>("/system-settings/ai-knowledge"),
  });

  useEffect(() => {
    if (query.data) {
      const loadedRules = query.data.rules?.length
        ? query.data.rules
        : (query.data.customInstructions || "").split("\n").map((s) => s.trim()).filter(Boolean);
      setRules(loadedRules);
      setDocuments(query.data.documents || []);
    }
  }, [query.data]);

  async function persistKnowledge(nextRules: string[], nextDocs: AiDoc[]) {
    try {
      setSaving(true);
      const customInstructions = nextRules.join("\n");
      await api("/admin/system-settings/ai-knowledge", {
        method: "PATCH",
        body: JSON.stringify({ customInstructions, rules: nextRules, documents: nextDocs }),
      });
      await qc.invalidateQueries({ queryKey: ["ai-knowledge"] });
    } catch {
      toast.error("Failed to save AI Knowledge Base.");
    } finally {
      setSaving(false);
    }
  }

  function addRule() {
    const trimmed = newRule.trim();
    if (!trimmed) return;
    const next = [...rules, trimmed];
    setRules(next);
    setNewRule("");
    toast.success(`Directive card added & activated!`);
    void persistKnowledge(next, documents);
  }

  function removeRule(index: number) {
    const next = rules.filter((_, i) => i !== index);
    setRules(next);
    toast.info("Removed directive card.");
    void persistKnowledge(next, documents);
  }

  async function handleSave() {
    await persistKnowledge(rules, documents);
    toast.success("Saved AI Knowledge Base & Directives!");
  }

  async function handleFileUpload(file: File) {
    if (file.size > 5_242_880) {
      toast.error("File must be under 5MB");
      return;
    }
    try {
      let text = "";
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        text = await file.text();
      } else {
        text = `Attached PDF Document: ${file.name}`;
      }
      const newDoc: AiDoc = {
        id: `doc_${Date.now()}`,
        name: file.name,
        content: text.slice(0, 50000),
        createdAt: new Date().toISOString(),
      };
      const nextDocs = [newDoc, ...documents];
      setDocuments(nextDocs);
      toast.success(`Saved & activated "${file.name}" document card!`);
      void persistKnowledge(rules, nextDocs);
    } catch {
      toast.error("Failed to read file.");
    }
  }

  function addManualDoc() {
    if (!newDocName.trim() || !newDocContent.trim()) {
      toast.error("Provide document title and content.");
      return;
    }
    const newDoc: AiDoc = {
      id: `doc_${Date.now()}`,
      name: newDocName.trim(),
      content: newDocContent.trim(),
      createdAt: new Date().toISOString(),
    };
    const nextDocs = [newDoc, ...documents];
    setDocuments(nextDocs);
    setNewDocName("");
    setNewDocContent("");
    setModalOpen(false);
    toast.success(`Saved & activated "${newDoc.name}" document card!`);
    void persistKnowledge(rules, nextDocs);
  }

  function deleteDoc(id: string) {
    const nextDocs = documents.filter((d) => d.id !== id);
    setDocuments(nextDocs);
    toast.info("Removed document card.");
    void persistKnowledge(rules, nextDocs);
  }

  if (query.isLoading) return <TableSkeleton rows={8} />;

  return (
    <div className="space-y-6">
      {/* Top Header & Rule Cards Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-4">
          <div className="flex items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
              <BrainCircuit className="size-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-foreground">AI System Directives & Knowledge Base</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Guide Gemini AI with platform guidelines and uploaded knowledge documents for scholarship matching.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-primary/25 bg-primary/10 px-3.5 py-2 text-xs font-bold text-primary shrink-0">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            <span>{saving ? "Saving..." : "Auto-saved & Active"}</span>
          </div>
        </div>

        {/* System Directives Rule Cards Input & List */}
        <div className="space-y-4">
          <label className="text-xs font-bold text-foreground flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Bot className="size-4 text-primary" />
              <span>Custom System Directives & Rules ({rules.length})</span>
            </span>
          </label>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addRule();
            }}
            className="flex items-center gap-2"
          >
            <Input
              value={newRule}
              onChange={(e) => setNewRule(e.target.value)}
              placeholder="Add a new system rule (e.g. Focus on fully funded STEM grants, urge early applications)..."
              className="h-11 rounded-xl border-border/80 bg-background text-xs sm:text-sm focus:border-primary flex-1 font-medium"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!newRule.trim()}
              className="h-11 rounded-xl px-5 text-xs font-bold gap-1 shrink-0 cursor-pointer"
            >
              <Plus className="size-4" />
              <span>Add Rule Card</span>
            </Button>
          </form>

          {rules.length === 0 ? (
            <p className="text-xs text-muted-foreground italic py-3">No custom system directives added yet. Type a rule above and click Add Rule Card.</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {rules.map((rule, idx) => (
                <div
                  key={idx}
                  className="group flex items-start justify-between gap-2 rounded-2xl border border-border/70 bg-background/60 p-3.5 text-xs font-semibold transition-all hover:border-primary/40 hover:bg-card shadow-xs"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-primary text-[10px] font-black">
                      {idx + 1}
                    </span>
                    <p className="text-foreground leading-relaxed flex-1 break-words">{rule}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRule(idx)}
                    title="Delete directive"
                    className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all cursor-pointer rounded-lg hover:bg-destructive/10 shrink-0"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Knowledge Documents Section */}
      <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/40 pb-4">
          <div>
            <h4 className="font-display text-sm font-bold text-foreground flex items-center gap-2">
              <FileText className="size-4 text-primary" />
              <span>Platform Knowledge Base Documents ({documents.length})</span>
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Upload PDF/TXT guides or paste scholarship datasets that Gemini will search when answering users.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-background hover:bg-muted px-3.5 py-2 text-xs font-bold text-foreground cursor-pointer transition-colors">
              <Upload className="size-3.5 text-primary" />
              <span>Upload Document</span>
              <input
                type="file"
                accept=".pdf,.txt,.doc,.docx,.md,.csv,.json"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && void handleFileUpload(e.target.files[0])}
              />
            </label>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(true)}
              className="h-9 rounded-xl border-border/80 text-xs font-bold gap-1.5"
            >
              <FilePlus className="size-3.5 text-primary" />
              <span>Paste Text</span>
            </Button>
          </div>
        </div>

        {/* Document Cards List */}
        {documents.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded-2xl p-6">
            <FileText className="size-8 mx-auto mb-2 text-primary opacity-40" />
            <p className="font-bold text-foreground">No knowledge base documents attached</p>
            <p className="mt-1">Upload files or paste scholarship guidelines above to train your platform AI.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-2xl border border-border/70 bg-background p-4 text-xs space-y-3 shadow-xs hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                      <FileText className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-foreground truncate block">{doc.name}</span>
                      <span className="text-[10px] text-muted-foreground font-medium">
                        {doc.content.length.toLocaleString()} characters
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteDoc(doc.id)}
                    className="p-1 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                    title="Delete document"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <p className="text-[11px] text-muted-foreground line-clamp-3 bg-muted/30 p-2.5 rounded-xl font-mono">
                  {doc.content}
                </p>

                <div className="text-[10px] text-muted-foreground font-medium border-t border-border/40 pt-2 flex items-center justify-between">
                  <span>Added {new Date(doc.createdAt).toLocaleDateString()}</span>
                  <span className="text-primary font-bold">Knowledge Card Active</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Manual Document Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border/40 pb-3">
              <h4 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                <FilePlus className="size-4 text-primary" />
                <span>Add Knowledge Base Document Card</span>
              </h4>
              <button onClick={() => setModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-foreground mb-1 block">Document Title</label>
                <Input
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  placeholder="e.g. Master's Fully Funded Scholarship Rules 2026"
                  className="h-10 rounded-xl"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground mb-1 block">Knowledge Text / Content</label>
                <textarea
                  value={newDocContent}
                  onChange={(e) => setNewDocContent(e.target.value)}
                  rows={6}
                  placeholder="Paste scholarship requirements, guidelines, or FAQ text here..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-xs text-foreground focus:border-primary outline-none font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button size="sm" onClick={addManualDoc} className="rounded-xl px-5 font-bold">
                Add Document Card
              </Button>
            </div>
          </div>
        </div>
      )}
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

  async function handleToggleIncluded(sectionId: string, currentVal: boolean, name: string) {
    const nextVal = !currentVal;
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, included: nextVal } : s)),
    );
    try {
      await api(`/trackers/admin/sections/${sectionId}`, {
        method: "PATCH",
        body: JSON.stringify({ included: nextVal }),
      });
      toast.success(`"${name}" is now ${nextVal ? "included" : "not included"}`);
    } catch {
      toast.error("Failed to update section.");
      await loadData();
    }
  }

  const [selectedSlugForModal, setSelectedSlugForModal] = useState<string>("applications");
  const [draggedInfo, setDraggedInfo] = useState<{ slug: string; subSection: string; index: number } | null>(null);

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

  function handleDragStart(e: React.DragEvent, slug: string, subSection: string, index: number) {
    setDraggedInfo({ slug, subSection, index });
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }

  async function handleDrop(e: React.DragEvent, slug: string, subSection: string, targetIndex: number) {
    e.preventDefault();
    if (
      !draggedInfo ||
      draggedInfo.slug !== slug ||
      draggedInfo.subSection !== subSection ||
      draggedInfo.index === targetIndex
    ) {
      setDraggedInfo(null);
      return;
    }

    const tabFields = sections
      .filter((s) => s.tracker_slug === slug && (s.sub_section || "General") === subSection)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const updatedTabFields = [...tabFields];
    const [removed] = updatedTabFields.splice(draggedInfo.index, 1);
    updatedTabFields.splice(targetIndex, 0, removed);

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

    setDraggedInfo(null);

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
        title="Loading Dynamic Tracker Configurations..."
        description="Fetching system trackers, pipeline status stages, form tabs, and custom fields..."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Global Actions */}
      <div className="rounded-3xl border border-border/80 bg-card p-6 md:p-7 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold text-foreground flex items-center gap-2">
            <SlidersHorizontal className="size-5 text-primary" />
            <span>Dynamic Tracker Configuration</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure system trackers, status options (pipeline stages), form tabs, and custom fields.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setTrackerModalOpen(true)}
          className="h-9 rounded-xl text-xs font-bold gap-1.5 shadow-sm cursor-pointer"
        >
          <Plus className="size-3.5" />
          Add Tracker
        </Button>
      </div>

      {/* Trackers Stacked vertically (Application Tracker, Professor Tracker, etc.) */}
      {allTrackers.map((tracker) => {
        const loaded = sections.filter((s) => s.tracker_slug === tracker.slug);
        const trackerSections = (
          loaded.length > 0
            ? loaded
            : DEFAULT_FALLBACK_SECTIONS.filter((s) => s.tracker_slug === tracker.slug)
        ).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

        const trackerTabs = Array.from(new Set(trackerSections.map((s) => s.sub_section || "General")));
        const isCustom = tracker.slug !== "applications" && tracker.slug !== "professors";

        return (
          <div key={tracker.slug} className="rounded-3xl border border-border/80 bg-card p-6 md:p-7 shadow-sm space-y-5">
            {/* Tracker Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-4">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                  {tracker.slug === "applications" ? (
                    <Briefcase className="size-5" />
                  ) : tracker.slug === "professors" ? (
                    <GraduationCap className="size-5" />
                  ) : (
                    <Layers className="size-5" />
                  )}
                </div>
                <div>
                  <h4 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                    {tracker.title}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {tracker.description || "Custom dynamic tracker configuration"}
                  </p>
                  {tracker.pipeline_stages && Array.isArray(tracker.pipeline_stages) && tracker.pipeline_stages.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mr-1">Status Options:</span>
                      {tracker.pipeline_stages.map((st: any, idx: number) => {
                        const name = typeof st === "string" ? st : st.name || st.id;
                        return (
                          <span key={idx} className="rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                            {name}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEditTracker(tracker)}
                  className="h-8 rounded-xl text-xs font-bold gap-1.5 shadow-xs cursor-pointer border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-200"
                >
                  <Pencil className="size-3.5" />
                  Edit Tracker
                </Button>

                {isCustom && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteTracker(tracker.slug, tracker.title)}
                    className="h-8 rounded-xl text-xs font-semibold text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="size-3.5 mr-1" />
                    Delete Tracker
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedSlugForModal(tracker.slug);
                    setTabModalOpen(true);
                  }}
                  className="h-8 rounded-xl text-xs font-bold gap-1.5 shadow-xs cursor-pointer border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-200"
                >
                  <Plus className="size-3.5" />
                  Add Tab
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSelectedSlugForModal(tracker.slug);
                    setEditingSection(null);
                    setConfigModalOpen(true);
                  }}
                  className="h-8 rounded-xl px-3.5 text-xs font-bold gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Add Field
                </Button>
              </div>
            </div>

            {/* Sub-sections (Tabs) laid out horizontally side-by-side */}
            {trackerSections.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded-2xl p-6 bg-background/30">
                <Layers className="size-7 mx-auto mb-2 text-primary opacity-40" />
                <p className="font-bold text-foreground text-xs">No sections or fields configured for "{tracker.title}"</p>
                <p className="mt-0.5 text-[11px]">Click "+ Add Field" above to configure dynamic fields.</p>
              </div>
            ) : (
              <div className="flex overflow-x-auto gap-4 pb-3 pt-1 no-scrollbar items-start max-w-full">
                {trackerTabs.map((tabName) => {
                  const tabFields = trackerSections.filter((s) => (s.sub_section || "General") === tabName);

                  return (
                    <div
                      key={tabName}
                      className="w-[340px] shrink-0 rounded-2xl border border-border/80 bg-background/40 p-4 space-y-3 flex flex-col"
                    >
                      {/* Tab Header */}
                      <div className="shrink-0 flex items-center justify-between border-b border-border/60 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="rounded-xl bg-primary/10 border border-primary/20 px-2.5 py-1 text-xs font-extrabold text-primary">
                            Tab: {tabName}
                          </span>
                          <span className="text-[11px] font-medium text-muted-foreground">({tabFields.length})</span>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setSelectedSlugForModal(tracker.slug);
                            setEditingSection({ sub_section: tabName });
                            setConfigModalOpen(true);
                          }}
                          className="h-7 rounded-xl text-[11px] font-bold gap-1 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs px-2.5 cursor-pointer"
                        >
                          <Plus className="size-3" />
                          Add Field
                        </Button>
                      </div>

                      {/* Vertical Field List (max 4 compact cards visible before vertical scroll) */}
                      <div className="flex flex-col gap-2 overflow-y-auto max-h-[250px] pr-1 min-h-0">
                        {tabFields.map((sec, idx) => (
                          <div
                            key={sec.id}
                            className="group relative flex items-center justify-between rounded-xl border border-border/70 bg-card/90 backdrop-blur-md px-3.5 py-2.5 shadow-xs transition-all duration-200 hover:border-primary/40 hover:bg-card hover:shadow-md hover:shadow-primary/5 shrink-0 gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className="flex flex-col items-center justify-center rounded-lg border border-border/60 bg-background/60 p-0.5 shadow-2xs group-hover:border-primary/30 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => void handleMoveFieldInTab(tracker.slug, tabName, idx, "up")}
                                  className="p-0.5 rounded-xs text-muted-foreground hover:text-primary hover:bg-primary/15 disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer active:scale-90"
                                  title="Move Up"
                                >
                                  <ChevronUp className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === tabFields.length - 1}
                                  onClick={() => void handleMoveFieldInTab(tracker.slug, tabName, idx, "down")}
                                  className="p-0.5 rounded-xs text-muted-foreground hover:text-primary hover:bg-primary/15 disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer active:scale-90"
                                  title="Move Down"
                                >
                                  <ChevronDown className="size-3.5" />
                                </button>
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h4 className="font-bold text-xs text-foreground truncate group-hover:text-primary transition-colors">
                                    {sec.name}
                                  </h4>
                                  {sec.is_group_by && (
                                    <span className="rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/30 px-2 py-0.5 text-[9px] font-extrabold shrink-0">
                                      🏷️ Group By
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 mt-1">
                                  <span className="rounded-lg bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[9px] font-bold shrink-0">
                                    {sec.field_type}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {/* Required Toggle Button */}
                              <button
                                type="button"
                                onClick={() => void handleToggleRequired(sec.id, sec.required, sec.name)}
                                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-extrabold transition-all duration-200 border cursor-pointer ${
                                  sec.required
                                    ? "bg-primary/15 text-primary border-primary/30"
                                    : "bg-muted/60 text-muted-foreground border-border/50 hover:bg-muted"
                                }`}
                                title={sec.required ? "Required field" : "Optional field"}
                              >
                                <span className={`size-1.5 rounded-full ${sec.required ? "bg-primary animate-pulse" : "bg-muted-foreground/40"}`} />
                                {sec.required ? "Required" : "Optional"}
                              </button>

                              {/* Actions */}
                              <div className="flex items-center gap-0.5 border-l border-border/40 pl-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSection(sec);
                                    setSelectedSlugForModal(tracker.slug);
                                    setConfigModalOpen(true);
                                  }}
                                  className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition cursor-pointer"
                                  title="Edit Section"
                                >
                                  <Pencil className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteSection(sec.id, sec.name)}
                                  className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition cursor-pointer"
                                  title="Delete Section"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* Add Tracker Modal */}
      <Dialog open={trackerModalOpen} onOpenChange={setTrackerModalOpen}>
        <DialogContent className="max-w-[420px] max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader className="shrink-0 pb-2 border-b border-border/60">
            <DialogTitle className="font-display text-lg font-bold text-foreground">
              Create New Tracker
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePushTracker} className="space-y-4 px-3.5 py-3.5 -mx-3.5 flex-1 overflow-y-auto">
            <div>
              <Label className="text-xs font-semibold">Tracker Title</Label>
              <Input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Visa Application Tracker"
                className="mt-1 text-xs rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Description</Label>
              <Textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Describe what this tracker is for..."
                className="mt-1 text-xs rounded-xl resize-none"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Status Options (Pipeline Stages)</Label>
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
                  placeholder="Type a status e.g. Under Review..."
                  className="text-xs rounded-xl flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddStatusItem}
                  disabled={!statusInputText.trim()}
                  className="rounded-xl text-xs font-bold px-3 h-9 shrink-0 bg-primary text-primary-foreground"
                >
                  <Plus className="size-3.5 mr-1" /> Add Status
                </Button>
              </div>

              {statusList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {statusList.map((st, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary shadow-xs"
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
              <p className="text-[10px] text-muted-foreground mt-1.5">
                Status options define board columns and status dropdown selections for this tracker.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={() => setTrackerModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={pushing || !newTitle.trim()} className="rounded-xl font-bold px-5">
                {pushing ? "Creating..." : "Create Tracker"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Tab Modal */}
      <Dialog open={tabModalOpen} onOpenChange={setTabModalOpen}>
        <DialogContent className="max-w-[400px] max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader className="shrink-0 pb-2 border-b border-border/60">
            <DialogTitle className="font-display text-lg font-bold text-foreground">
              Create New Tab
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
              <Label className="text-xs font-semibold">Tab Name</Label>
              <Input
                required
                value={newTabName}
                onChange={(e) => setNewTabName(e.target.value)}
                placeholder="e.g. Basic & Funding, Timeline & Dates"
                className="mt-1 text-xs rounded-xl"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={() => setTabModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={!newTabName.trim()} className="rounded-xl font-bold px-5">
                Create Tab
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Tracker Modal */}
      <Dialog open={editTrackerModalOpen} onOpenChange={setEditTrackerModalOpen}>
        <DialogContent className="max-w-[480px] max-h-[85vh] flex flex-col overflow-hidden rounded-2xl border-border bg-card p-6 shadow-xl">
          <DialogHeader className="shrink-0 pb-2 border-b border-border/60">
            <DialogTitle className="font-display text-lg font-bold text-foreground flex items-center gap-2">
              <Pencil className="size-4 text-primary" />
              <span>Edit Tracker & Status Options</span>
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleSaveEditTracker(e)} className="space-y-4 px-3.5 py-3.5 -mx-3.5 flex-1 overflow-y-auto">
            <div>
              <Label className="text-xs font-semibold">Tracker Title</Label>
              <Input
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="e.g. Application Tracker or Grant Tracker"
                className="mt-1 text-xs rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Description</Label>
              <Textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Describe what this tracker is for..."
                className="mt-1 text-xs rounded-xl resize-none"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Status Options (Pipeline Stages)</Label>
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
                  placeholder="Type a status e.g. Under Review..."
                  className="text-xs rounded-xl flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddEditStatusItem}
                  disabled={!editStatusInputText.trim()}
                  className="rounded-xl text-xs font-bold px-3 h-9 shrink-0 bg-primary text-primary-foreground"
                >
                  <Plus className="size-3.5 mr-1" /> Add Status
                </Button>
              </div>

              {editStatusList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {editStatusList.map((st, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-bold text-primary shadow-xs"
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
              <p className="text-[10px] text-muted-foreground mt-1.5">
                Status options define board columns and status dropdown selections for this tracker.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditTrackerModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={updatingTracker || !editTitle.trim()} className="rounded-xl font-bold px-5">
                {updatingTracker ? "Saving..." : "Save Changes"}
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
        title="Delete Custom Tracker"
        description={`Are you sure you want to delete the tracker "${deleteTrackerTarget?.title}"? All sections and data in this tracker will be deleted.`}
        confirmLabel="Delete Tracker"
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
        title="Delete Tracker Section"
        description={`Are you sure you want to delete section "${deleteSectionTarget?.name}"?`}
        confirmLabel="Delete Section"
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
  const [draggedInfo, setDraggedInfo] = useState<{ slug: string; subSection: string; index: number } | null>(null);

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

  function handleDragStart(e: React.DragEvent, slug: string, subSection: string, index: number) {
    setDraggedInfo({ slug, subSection, index });
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }

  async function handleDrop(e: React.DragEvent, slug: string, subSection: string, targetIndex: number) {
    e.preventDefault();
    if (
      !draggedInfo ||
      draggedInfo.slug !== slug ||
      draggedInfo.subSection !== subSection ||
      draggedInfo.index === targetIndex
    ) {
      setDraggedInfo(null);
      return;
    }

    const tabFields = sections
      .filter((s) => s.tracker_slug === slug && (s.sub_section || "General") === subSection)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const updatedTabFields = [...tabFields];
    const [removed] = updatedTabFields.splice(draggedInfo.index, 1);
    updatedTabFields.splice(targetIndex, 0, removed);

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

    setDraggedInfo(null);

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

  async function handleToggleIncluded(sectionId: string, currentVal: boolean, name: string) {
    const nextVal = !currentVal;
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, included: nextVal } : s)),
    );
    try {
      await api(`/trackers/admin/sections/${sectionId}`, {
        method: "PATCH",
        body: JSON.stringify({ included: nextVal }),
      });
      toast.success(`"${name}" is now ${nextVal ? "included" : "not included"}`);
    } catch {
      toast.error("Failed to update section.");
      await loadData();
    }
  }

  async function handleMoveSection(managerSlug: string, index: number, direction: "up" | "down") {
    const managerSecs = sections
      .filter((s) => s.tracker_slug === managerSlug)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= managerSecs.length) return;

    const copy = [...managerSecs];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);

    const reordered = copy.map((sec, i) => ({ id: sec.id, order: i }));
    setSections((prev) =>
      prev.map((s) => {
        const found = reordered.find((r) => r.id === s.id);
        return found ? { ...s, order: found.order } : s;
      })
    );

    try {
      await api("/trackers/admin/sections/reorder", {
        method: "PATCH",
        body: JSON.stringify({ items: reordered }),
      });
      toast.success("Field reordered");
    } catch {
      toast.error("Failed to reorder fields.");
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
        title="Loading Manager Tool Configurations..."
        description="Fetching opportunity & blog form fields, form tabs, and section definitions..."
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
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-3xl border border-primary/30 bg-card/60 p-6 md:p-7 backdrop-blur-xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20">
            <ShieldCheck className="size-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-display text-foreground">Manager Tool & Form Configuration</h3>
            <p className="text-xs text-muted-foreground">
              Define form tabs, custom fields, required inputs, and field order for posting opportunities and blogs.
            </p>
          </div>
        </div>
      </div>

      {/* Stacked Manager Form Editors */}
      {allManagers.map((mgr) => {
        const loaded = sections.filter((s) => s.tracker_slug === mgr.slug);
        const mgrSections = (
          loaded.length > 0
            ? loaded
            : DEFAULT_FALLBACK_SECTIONS.filter((s) => s.tracker_slug === mgr.slug)
        ).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

        const mgrTabs = Array.from(new Set(mgrSections.map((s) => s.sub_section || "General")));

        return (
          <div key={mgr.slug} className="rounded-3xl border border-border/80 bg-card p-6 md:p-7 shadow-sm space-y-5">
            {/* Manager Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-4">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                  {mgr.slug === "blogs" ? <FileText className="size-5" /> : <GraduationCap className="size-5" />}
                </div>
                <div>
                  <h4 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                    {mgr.title}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {mgr.description || "Manager form configuration"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedSlugForModal(mgr.slug);
                    setTabModalOpen(true);
                  }}
                  className="h-8 rounded-xl text-xs font-bold gap-1.5 shadow-xs cursor-pointer border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-200"
                >
                  <Plus className="size-3.5" />
                  Add Tab
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSelectedSlugForModal(mgr.slug);
                    setEditingSection(null);
                    setConfigModalOpen(true);
                  }}
                  className="h-8 rounded-xl px-3.5 text-xs font-bold gap-1.5 shadow-sm cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Add Field
                </Button>
              </div>
            </div>

            {/* Form Sub-sections (Tabs) laid out horizontally side-by-side */}
            {mgrSections.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded-2xl p-6 bg-background/30">
                <Layers className="size-7 mx-auto mb-2 text-primary opacity-40" />
                <p className="font-bold text-foreground text-xs">No fields configured for "{mgr.title}"</p>
                <p className="mt-0.5 text-[11px]">Click "+ Add Field" above to add dynamic fields.</p>
              </div>
            ) : (
              <div className="flex overflow-x-auto gap-4 pb-3 pt-1 no-scrollbar items-start max-w-full">
                {mgrTabs.map((tabName) => {
                  const tabFields = mgrSections.filter((s) => (s.sub_section || "General") === tabName);

                  return (
                    <div
                      key={tabName}
                      className="w-[340px] shrink-0 rounded-2xl border border-border/80 bg-background/40 p-4 space-y-3 flex flex-col"
                    >
                      {/* Tab Header */}
                      <div className="shrink-0 flex items-center justify-between border-b border-border/60 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="rounded-xl bg-primary/10 border border-primary/20 px-2.5 py-1 text-xs font-extrabold text-primary">
                            Tab: {tabName}
                          </span>
                          <span className="text-[11px] font-medium text-muted-foreground">({tabFields.length})</span>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setSelectedSlugForModal(mgr.slug);
                            setEditingSection({ sub_section: tabName });
                            setConfigModalOpen(true);
                          }}
                          className="h-7 rounded-xl text-[11px] font-bold gap-1 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs px-2.5 cursor-pointer"
                        >
                          <Plus className="size-3" />
                          Add Field
                        </Button>
                      </div>

                      {/* Vertical Field List with Reorder Controls */}
                      <div className="flex flex-col gap-2 overflow-y-auto max-h-[260px] pr-1 min-h-0">
                        {tabFields.map((sec, idx) => (
                          <div
                            key={sec.id}
                            className="group relative flex items-center justify-between rounded-xl border border-border/70 bg-card/90 backdrop-blur-md px-3.5 py-2.5 shadow-xs transition-all duration-200 hover:border-primary/40 hover:bg-card hover:shadow-md hover:shadow-primary/5 shrink-0 gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className="flex flex-col items-center justify-center rounded-lg border border-border/60 bg-background/60 p-0.5 shadow-2xs group-hover:border-primary/30 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => void handleMoveFieldInTab(mgr.slug, tabName, idx, "up")}
                                  className="p-0.5 rounded-xs text-muted-foreground hover:text-primary hover:bg-primary/15 disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer active:scale-90"
                                  title="Move Up"
                                >
                                  <ChevronUp className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === tabFields.length - 1}
                                  onClick={() => void handleMoveFieldInTab(mgr.slug, tabName, idx, "down")}
                                  className="p-0.5 rounded-xs text-muted-foreground hover:text-primary hover:bg-primary/15 disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer active:scale-90"
                                  title="Move Down"
                                >
                                  <ChevronDown className="size-3.5" />
                                </button>
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="font-bold text-xs text-foreground truncate group-hover:text-primary transition-colors">{sec.name}</h4>
                                <div className="flex items-center gap-1.5 mt-1">
                                  <span className="rounded-lg bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[9px] font-bold shrink-0">
                                    {sec.field_type}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {/* Required Toggle Button */}
                              <button
                                type="button"
                                onClick={() => void handleToggleRequired(sec.id, sec.required, sec.name)}
                                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-extrabold transition-all duration-200 border cursor-pointer ${
                                  sec.required
                                    ? "bg-primary/15 text-primary border-primary/30"
                                    : "bg-muted/60 text-muted-foreground border-border/50 hover:bg-muted"
                                }`}
                                title={sec.required ? "Required field" : "Optional field"}
                              >
                                <span className={`size-1.5 rounded-full ${sec.required ? "bg-primary animate-pulse" : "bg-muted-foreground/40"}`} />
                                {sec.required ? "Required" : "Optional"}
                              </button>

                              {/* Field Actions */}
                              <div className="flex items-center gap-0.5 border-l border-border/40 pl-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSection(sec);
                                    setSelectedSlugForModal(mgr.slug);
                                    setConfigModalOpen(true);
                                  }}
                                  className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition cursor-pointer"
                                  title="Edit Section"
                                >
                                  <Pencil className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSection(sec.id, sec.name)}
                                  className="size-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition cursor-pointer"
                                  title="Delete Section"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* ADD NEW TAB MODAL */}
      <Dialog open={tabModalOpen} onOpenChange={setTabModalOpen}>
        <DialogContent className="max-w-md rounded-3xl border-border bg-card p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-foreground">Add New Tab / Sub-Section</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-bold text-foreground mb-1.5 block">Tab / Sub-section Name</Label>
              <Input
                value={newTabName}
                onChange={(e) => setNewTabName(e.target.value)}
                placeholder="e.g. Requirements, General Info, Media..."
                className="h-10 text-xs rounded-xl"
              />
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border/40 pt-4">
              <Button type="button" variant="outline" size="sm" onClick={() => setTabModalOpen(false)} className="rounded-xl text-xs">
                Cancel
              </Button>
              <Button type="button" size="sm" disabled={!newTabName.trim()} onClick={handleCreateTab} className="rounded-xl text-xs font-bold px-5">
                Create Tab & Add Field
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
        title="Delete Form Field"
        description={`Are you sure you want to delete field "${deleteSectionTarget?.name}"?`}
        confirmLabel="Delete Field"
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

function GroupedCategoriesAdminEditor() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");

  const sysSettings = useQuery({
    queryKey: ["system-settings"],
    queryFn: () =>
      api<{
        categories: string[];
        blog_categories: string[];
        study_levels: string[];
        regions: string[];
        countries: string[];
        fields_of_study: string[];
        contact_topics: string[];
      }>("/system-settings"),
  });

  const [inputs, setInputs] = useState<Record<string, string>>({});

  function setInputValue(key: string, val: string) {
    setInputs((prev) => ({ ...prev, [key]: val }));
  }

  const categories = sysSettings.data?.categories ?? [];
  const blogCategories = sysSettings.data?.blog_categories ?? [];
  const contactTopics = sysSettings.data?.contact_topics ?? [];
  const fieldsOfStudy = sysSettings.data?.fields_of_study ?? [];
  const studyLevels = sysSettings.data?.study_levels ?? [];
  const regions = sysSettings.data?.regions ?? [];

  async function handleAddItem(key: string, list: string[]) {
    const val = (inputs[key] ?? "").trim();
    if (!val) return;
    if (list.some((i) => i.toLowerCase() === val.toLowerCase())) {
      toast.error(`"${val}" is already in the list.`);
      return;
    }
    const nextList = [val, ...list];
    try {
      await api(`/admin/system-settings/${key}`, {
        method: "PATCH",
        body: JSON.stringify({ items: nextList }),
      });
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      setInputValue(key, "");
      toast.success(`Added "${val}"!`);
    } catch {
      toast.error("Failed to update category.");
    }
  }

  async function handleRemoveItem(key: string, list: string[], index: number) {
    const nextList = list.filter((_, i) => i !== index);
    try {
      await api(`/admin/system-settings/${key}`, {
        method: "PATCH",
        body: JSON.stringify({ items: nextList }),
      });
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      toast.success(`Removed item.`);
    } catch {
      toast.error("Failed to remove item.");
    }
  }

  if (sysSettings.isLoading) return <TableSkeleton rows={8} />;

  const groups = [
    {
      key: "categories",
      title: "Scholarship & Opportunity Categories",
      icon: Tag,
      description: "Categories for classifying scholarships, fellowships, and funding opportunities.",
      items: categories,
    },
    {
      key: "blog_categories",
      title: "Blog & Guide Article Categories",
      icon: FileText,
      description: "Categories and tags for article publishing, application guides, and AI tips.",
      items: blogCategories,
    },
    {
      key: "contact_topics",
      title: "Contact Form Inquiry Topics",
      icon: MessageCircle,
      description: "Subject topics available in the user contact form dropdown.",
      items: contactTopics,
    },
    {
      key: "post_categories",
      title: "Funding Type",
      icon: Layers,
      description: "Funding type labels for platform posts, scholarships, and manager entries (e.g. Full Funding, Partial Funding, Research Grant, Fellowship).",
      items: (sysSettings.data as any)?.post_categories ?? ["Full Funding", "Partial Funding", "Research Grant", "Fellowship"],
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="rounded-3xl border border-primary/30 bg-card/60 p-6 md:p-8 backdrop-blur-xl shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20">
              <Tag className="size-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold font-display text-foreground">Categories Taxonomy</h3>
              <p className="text-xs text-muted-foreground">
                Manage and configure scholarship categories, blog article topics, contact form subject lines, and post tags.
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 rounded-xl bg-background/50 border-border/60 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Grid of Category Groups */}
      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map((group) => {
          const GroupIcon = group.icon;
          const filtered = group.items.filter((item: string) =>
            item.toLowerCase().includes(search.trim().toLowerCase())
          );
          const currentVal = inputs[group.key] ?? "";

          return (
            <div
              key={group.key}
              className="flex flex-col rounded-3xl border border-border/60 bg-card/60 p-6 backdrop-blur-xl shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-border/40 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <GroupIcon className="size-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground text-sm">{group.title}</h4>
                    <p className="text-[11px] text-muted-foreground">{group.description}</p>
                  </div>
                </div>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                  {group.items.length}
                </span>
              </div>

              {/* Add Input Bar */}
              <div className="flex gap-2">
                <Input
                  placeholder={`Add new ${group.title.toLowerCase().slice(0, 15)} item...`}
                  value={currentVal}
                  onChange={(e) => setInputValue(group.key, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleAddItem(group.key, group.items);
                    }
                  }}
                  className="h-9 text-xs rounded-xl flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleAddItem(group.key, group.items)}
                  className="h-9 rounded-xl text-xs font-bold px-3 shrink-0 bg-primary text-primary-foreground"
                >
                  <Plus className="size-3.5 mr-1" /> Add
                </Button>
              </div>

              {/* Items List */}
              <div className="flex-1 flex flex-wrap items-start content-start gap-1.5 max-h-56 overflow-y-auto p-2 border border-border/40 rounded-2xl bg-background/30">
                {filtered.map((item: string) => {
                  const originalIdx = group.items.indexOf(item);
                  return (
                    <span
                      key={item}
                      className="h-auto shrink-0 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary shadow-xs transition-all hover:bg-primary/20"
                    >
                      <span className="capitalize">{item}</span>
                      <button
                        type="button"
                        onClick={() => void handleRemoveItem(group.key, group.items, originalIdx)}
                        className="text-primary/70 hover:text-destructive cursor-pointer transition-colors"
                        title={`Remove ${item}`}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  );
                })}

                {filtered.length === 0 && (
                  <p className="text-xs text-muted-foreground p-3 text-center w-full">
                    {search ? `No items match "${search}"` : "No categories defined yet."}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GroupedLocationsAdminEditor() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [inputs, setInputs] = useState<Record<string, string>>({});

  const sysSettings = useQuery({
    queryKey: ["system-settings"],
    queryFn: () =>
      api<{
        countries: string[];
        regions: string[];
      }>("/system-settings"),
  });

  function setInputValue(key: string, val: string) {
    setInputs((prev) => ({ ...prev, [key]: val }));
  }

  const countries = sysSettings.data?.countries ?? [];
  const regions = sysSettings.data?.regions ?? [];

  async function handleAddItem(key: string, list: string[]) {
    const val = (inputs[key] ?? "").trim();
    if (!val) return;
    if (list.some((i) => i.toLowerCase() === val.toLowerCase())) {
      toast.error(`"${val}" is already in the list.`);
      return;
    }
    const nextList = [val, ...list];
    try {
      await api(`/admin/system-settings/${key}`, {
        method: "PATCH",
        body: JSON.stringify({ items: nextList }),
      });
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      setInputValue(key, "");
      toast.success(`Added "${val}"!`);
    } catch {
      toast.error("Failed to update location setting.");
    }
  }

  async function handleRemoveItem(key: string, list: string[], index: number) {
    const nextList = list.filter((_, i) => i !== index);
    try {
      await api(`/admin/system-settings/${key}`, {
        method: "PATCH",
        body: JSON.stringify({ items: nextList }),
      });
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      toast.success(`Removed item.`);
    } catch {
      toast.error("Failed to remove item.");
    }
  }

  if (sysSettings.isLoading) return <TableSkeleton rows={8} />;

  const groups = [
    {
      key: "countries",
      title: "Supported Countries",
      icon: Globe,
      description: "Available country options for scholarship destination filtering and professor locations.",
      items: countries,
    },
    {
      key: "regions",
      title: "Target Geographic Regions",
      icon: MapPin,
      description: "Regional zones (e.g., Europe, Asia-Pacific, North America, Global).",
      items: regions,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="rounded-3xl border border-primary/30 bg-card/60 p-6 md:p-8 backdrop-blur-xl shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20">
              <Globe className="size-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold font-display text-foreground">Countries & Target Regions</h3>
              <p className="text-xs text-muted-foreground">
                Configure countries and geographical target regions for study destinations and search filters.
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search countries & regions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 rounded-xl bg-background/50 border-border/60 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map((group) => {
          const GroupIcon = group.icon;
          const filtered = group.items.filter((item: string) =>
            item.toLowerCase().includes(search.trim().toLowerCase())
          );
          const currentVal = inputs[group.key] ?? "";

          return (
            <div
              key={group.key}
              className="flex flex-col rounded-3xl border border-border/60 bg-card/60 p-6 backdrop-blur-xl shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-border/40 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <GroupIcon className="size-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground text-sm">{group.title}</h4>
                    <p className="text-[11px] text-muted-foreground">{group.description}</p>
                  </div>
                </div>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                  {group.items.length}
                </span>
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder={`Add new ${group.title.toLowerCase().slice(0, 15)}...`}
                  value={currentVal}
                  onChange={(e) => setInputValue(group.key, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleAddItem(group.key, group.items);
                    }
                  }}
                  className="h-9 text-xs rounded-xl flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleAddItem(group.key, group.items)}
                  className="h-9 rounded-xl text-xs font-bold px-3 shrink-0 bg-primary text-primary-foreground"
                >
                  <Plus className="size-3.5 mr-1" /> Add
                </Button>
              </div>

              <div className="flex-1 flex flex-wrap items-start content-start gap-1.5 max-h-56 overflow-y-auto p-2 border border-border/40 rounded-2xl bg-background/30">
                {filtered.map((item: string) => {
                  const originalIdx = group.items.indexOf(item);
                  return (
                    <span
                      key={item}
                      className="h-auto shrink-0 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary shadow-xs hover:bg-primary/20 transition-all"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() => void handleRemoveItem(group.key, group.items, originalIdx)}
                        className="text-primary/70 hover:text-destructive cursor-pointer transition-colors"
                        title={`Remove ${item}`}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  );
                })}

                {filtered.length === 0 && (
                  <p className="text-xs text-muted-foreground p-3 text-center w-full">
                    {search ? `No items match "${search}"` : "No entries configured."}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GroupedAcademicsAdminEditor() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [inputs, setInputs] = useState<Record<string, string>>({});

  const sysSettings = useQuery({
    queryKey: ["system-settings"],
    queryFn: () =>
      api<{
        study_levels: string[];
        fields_of_study: string[];
      }>("/system-settings"),
  });

  function setInputValue(key: string, val: string) {
    setInputs((prev) => ({ ...prev, [key]: val }));
  }

  const studyLevels = sysSettings.data?.study_levels ?? [];
  const fieldsOfStudy = sysSettings.data?.fields_of_study ?? [];

  async function handleAddItem(key: string, list: string[]) {
    const val = (inputs[key] ?? "").trim();
    if (!val) return;
    if (list.some((i) => i.toLowerCase() === val.toLowerCase())) {
      toast.error(`"${val}" is already in the list.`);
      return;
    }
    const nextList = [val, ...list];
    try {
      await api(`/admin/system-settings/${key}`, {
        method: "PATCH",
        body: JSON.stringify({ items: nextList }),
      });
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      setInputValue(key, "");
      toast.success(`Added "${val}"!`);
    } catch {
      toast.error("Failed to update academic setting.");
    }
  }

  async function handleRemoveItem(key: string, list: string[], index: number) {
    const nextList = list.filter((_, i) => i !== index);
    try {
      await api(`/admin/system-settings/${key}`, {
        method: "PATCH",
        body: JSON.stringify({ items: nextList }),
      });
      await qc.invalidateQueries({ queryKey: ["system-settings"] });
      toast.success(`Removed item.`);
    } catch {
      toast.error("Failed to remove item.");
    }
  }

  if (sysSettings.isLoading) return <TableSkeleton rows={8} />;

  const groups = [
    {
      key: "study_levels",
      title: "Degree & Study Levels",
      icon: GraduationCap,
      description: "Education levels (e.g. Undergraduate, Master's, PhD, Postdoc, Short Course).",
      items: studyLevels,
    },
    {
      key: "fields_of_study",
      title: "Fields of Study & Disciplines",
      icon: BookOpen,
      description: "Academic subject areas and faculties for scholarship matching.",
      items: fieldsOfStudy,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="rounded-3xl border border-primary/30 bg-card/60 p-6 md:p-8 backdrop-blur-xl shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20">
              <BookOpen className="size-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold font-display text-foreground">Academics & Study Programs</h3>
              <p className="text-xs text-muted-foreground">
                Configure degree study levels and academic fields of study across the platform.
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search study levels & fields..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 rounded-xl bg-background/50 border-border/60 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map((group) => {
          const GroupIcon = group.icon;
          const filtered = group.items.filter((item: string) =>
            item.toLowerCase().includes(search.trim().toLowerCase())
          );
          const currentVal = inputs[group.key] ?? "";

          return (
            <div
              key={group.key}
              className="flex flex-col rounded-3xl border border-border/60 bg-card/60 p-6 backdrop-blur-xl shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-border/40 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <GroupIcon className="size-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground text-sm">{group.title}</h4>
                    <p className="text-[11px] text-muted-foreground">{group.description}</p>
                  </div>
                </div>
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary border border-primary/20">
                  {group.items.length}
                </span>
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder={`Add new ${group.title.toLowerCase().slice(0, 15)}...`}
                  value={currentVal}
                  onChange={(e) => setInputValue(group.key, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleAddItem(group.key, group.items);
                    }
                  }}
                  className="h-9 text-xs rounded-xl flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleAddItem(group.key, group.items)}
                  className="h-9 rounded-xl text-xs font-bold px-3 shrink-0 bg-primary text-primary-foreground"
                >
                  <Plus className="size-3.5 mr-1" /> Add
                </Button>
              </div>

              <div className="flex-1 flex flex-wrap items-start content-start gap-1.5 max-h-56 overflow-y-auto p-2 border border-border/40 rounded-2xl bg-background/30">
                {filtered.map((item: string) => {
                  const originalIdx = group.items.indexOf(item);
                  return (
                    <span
                      key={item}
                      className="h-auto shrink-0 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary shadow-xs hover:bg-primary/20 transition-all"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() => void handleRemoveItem(group.key, group.items, originalIdx)}
                        className="text-primary/70 hover:text-destructive cursor-pointer transition-colors"
                        title={`Remove ${item}`}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  );
                })}

                {filtered.length === 0 && (
                  <p className="text-xs text-muted-foreground p-3 text-center w-full">
                    {search ? `No items match "${search}"` : "No entries configured."}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}




