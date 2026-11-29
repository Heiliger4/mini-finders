"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  BrainCircuit,
  Plus,
  Trash2,
  Lock,
  Upload,
  FilePlus,
  X,
  FileText,
  Bot,
  Sparkles,
  KeyRound,
} from "lucide-react";
import { TableSkeleton } from "@/components/ui/skeleton";

type AiDoc = {
  id: string;
  name: string;
  content: string;
  createdAt: string;
};

export function UserAiKnowledgeEditor() {
  const qc = useQueryClient();
  const { me } = useAuth();
  const ownKeyEnabled = Boolean(me);
  const [rules, setRules] = useState<string[]>([]);
  const [newRule, setNewRule] = useState("");
  const [documents, setDocuments] = useState<AiDoc[]>([]);
  const [saving, setSaving] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [keyBusy, setKeyBusy] = useState(false);
  const [modelInput, setModelInput] = useState<string | null>(null);
  const [modelBusy, setModelBusy] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [newDocContent, setNewDocContent] = useState("");

  const query = useQuery({
    queryKey: ["user-ai-settings"],
    queryFn: () =>
      api<{
        customInstructions: string;
        rules?: string[];
        documents: AiDoc[];
        hasOpenRouterKey?: boolean;
        openRouterModel?: string | null;
      }>(
        "/user/ai-settings",
      ),
  });

  const [initialized, setInitialized] = useState(false);
  if (query.data && !initialized) {
    const loadedRules = query.data.rules?.length
      ? query.data.rules
      : (query.data.customInstructions || "").split("\n").map((s) => s.trim()).filter(Boolean);
    setRules(loadedRules);
    setDocuments(query.data.documents || []);
    setInitialized(true);
  }

  async function saveKey(value: string) {
    try {
      setKeyBusy(true);
      await api("/user/ai-settings", {
        method: "PATCH",
        body: JSON.stringify({ openRouterKey: value.trim() }),
      });
      setKeyInput("");
      await qc.invalidateQueries({ queryKey: ["user-ai-settings"] });
      toast.success(value.trim() ? "Personal OpenRouter key saved." : "Personal OpenRouter key cleared.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the OpenRouter key.");
    } finally {
      setKeyBusy(false);
    }
  }

  async function saveModel(value: string) {
    try {
      setModelBusy(true);
      await api("/user/ai-settings", {
        method: "PATCH",
        body: JSON.stringify({ openRouterModel: value.trim() || null }),
      });
      setModelInput(null);
      await qc.invalidateQueries({ queryKey: ["user-ai-settings"] });
      toast.success(value.trim() ? "Advisor model saved." : "Advisor model reset to the default.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the model.");
    } finally {
      setModelBusy(false);
    }
  }

  async function persistKnowledge(nextRules: string[], nextDocs: AiDoc[]) {
    try {
      setSaving(true);
      const customInstructions = nextRules.join("\n");
      await api("/user/ai-settings", {
        method: "PATCH",
        body: JSON.stringify({ customInstructions, rules: nextRules, documents: nextDocs }),
      });
      await qc.invalidateQueries({ queryKey: ["user-ai-settings"] });
    } catch {
      toast.error("Failed to save private AI settings.");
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
    toast.success(`Private rule card added & activated!`);
    void persistKnowledge(next, documents);
  }

  function removeRule(index: number) {
    const next = rules.filter((_, i) => i !== index);
    setRules(next);
    toast.info("Removed private directive.");
    void persistKnowledge(next, documents);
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
        id: `user_doc_${Date.now()}`,
        name: file.name,
        content: text.slice(0, 50000),
        createdAt: new Date().toISOString(),
      };
      const nextDocs = [newDoc, ...documents];
      setDocuments(nextDocs);
      toast.success(`Saved private document "${file.name}"!`);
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
      id: `user_doc_${Date.now()}`,
      name: newDocName.trim(),
      content: newDocContent.trim(),
      createdAt: new Date().toISOString(),
    };
    const nextDocs = [newDoc, ...documents];
    setDocuments(nextDocs);
    setNewDocName("");
    setNewDocContent("");
    setModalOpen(false);
    toast.success(`Saved private document "${newDoc.name}"!`);
    void persistKnowledge(rules, nextDocs);
  }

  function deleteDoc(id: string) {
    const nextDocs = documents.filter((d) => d.id !== id);
    setDocuments(nextDocs);
    toast.info("Removed document.");
    void persistKnowledge(rules, nextDocs);
  }

  if (query.isLoading) return <TableSkeleton rows={6} />;

  return (
    <div className="dash-panel rounded-3xl border border-primary/30 bg-card/70 backdrop-blur-md p-6 shadow-xl space-y-6">
      {/* Privacy Header & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/20 text-primary border border-primary/30 shadow-md">
            <Lock className="size-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="font-display text-base font-extrabold tracking-tight text-foreground">
                My Private AI Advisor Settings & Knowledge Base
              </h3>
              <span className="rounded-full bg-primary/20 border border-primary/40 px-2.5 py-0.5 text-[9px] font-black uppercase text-primary">
                🔒 Private to You
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Define custom personas, tone rules, or upload personal documents (resumes, SOPs, transcripts). Admins cannot see your private rules or documents.
            </p>
          </div>
        </div>

        <span className="text-[10px] text-primary font-extrabold flex items-center gap-1.5 bg-primary/10 border border-primary/30 px-3.5 py-1.5 rounded-full shrink-0">
          <Sparkles className="size-3.5 text-primary" /> Priority 1 in AI Chat
        </span>
      </div>

      {ownKeyEnabled && (
        <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/30 p-4">
          <label className="text-xs font-extrabold text-foreground flex items-center gap-2">
            <div className="grid size-7 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <KeyRound className="size-4" />
            </div>
            <span>Personal OpenRouter key</span>
            {query.data?.hasOpenRouterKey && (
              <span className="rounded-full bg-primary/15 border border-primary/30 px-2 py-0.5 text-[9px] font-black uppercase text-primary">
                Key saved
              </span>
            )}
          </label>
          <p className="text-xs text-muted-foreground">
            Optional. When a key is saved, the AI advisor always answers with your OpenRouter account instead of
            Finders AI, with no daily limit from your plan. Get a key at openrouter.ai/keys. It is stored encrypted and
            never shown again.
          </p>
          <form
            className="flex flex-col gap-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              void saveKey(keyInput);
            }}
          >
            <Input
              type="password"
              autoComplete="off"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={query.data?.hasOpenRouterKey ? "Paste a new key to replace the saved one" : "sk-or-..."}
              className="flex-1"
            />
            <Button type="submit" disabled={keyBusy || !keyInput.trim()}>
              {keyBusy ? "Saving" : "Save key"}
            </Button>
            {query.data?.hasOpenRouterKey && (
              <Button type="button" variant="outline" disabled={keyBusy} onClick={() => void saveKey("")}>
                Clear
              </Button>
            )}
          </form>
          {query.data?.hasOpenRouterKey && (
            <form
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                void saveModel(modelInput ?? query.data?.openRouterModel ?? "");
              }}
            >
              <Input
                value={modelInput ?? query.data?.openRouterModel ?? ""}
                onChange={(e) => setModelInput(e.target.value)}
                placeholder="Model (optional), e.g. openai/gpt-4o-mini"
                aria-label="OpenRouter model id"
                className="flex-1"
              />
              <Button type="submit" variant="outline" disabled={modelBusy || modelInput === null}>
                {modelBusy ? "Saving" : "Save model"}
              </Button>
            </form>
          )}
        </div>
      )}

      {/* Rules Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-extrabold text-foreground flex items-center gap-2">
            <div className="grid size-7 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Bot className="size-4" />
            </div>
            <span>My Personal AI Rules & Directives ({rules.length})</span>
          </label>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addRule();
          }}
          className="flex items-center gap-3"
        >
          <Input
            value={newRule}
            onChange={(e) => setNewRule(e.target.value)}
            placeholder="Add personal AI directive (e.g., Act as a strict Harvard Admissions Officer, focus on Machine Learning grants)..."
            className="h-12 rounded-2xl border-border/80 bg-background/80 text-xs sm:text-sm focus:border-primary flex-1 font-medium shadow-xs"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!newRule.trim()}
            className="h-12 rounded-2xl px-6 text-xs font-bold gap-1.5 shrink-0 cursor-pointer shadow-md shadow-primary/20"
          >
            <Plus className="size-4" />
            <span>Add Rule</span>
          </Button>
        </form>

        {rules.length === 0 ? (
          <p className="text-xs text-muted-foreground italic py-3 text-center bg-muted/20 rounded-2xl border border-border/40">
            No personal AI directives added yet. Type a rule above to personalize your AI Advisor persona.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {rules.map((rule, idx) => (
              <div
                key={idx}
                className="group flex items-start justify-between gap-3 rounded-2xl border border-border/70 bg-background/70 p-4 text-xs font-semibold transition-all hover:border-primary/40 hover:bg-card shadow-xs"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary text-[10px] font-extrabold border border-primary/20">
                    {idx + 1}
                  </span>
                  <p className="text-foreground leading-relaxed flex-1 break-words">{rule}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeRule(idx)}
                  title="Delete rule"
                  className="opacity-0 group-hover:opacity-100 p-1.5 text-muted-foreground hover:text-destructive transition-all cursor-pointer rounded-xl hover:bg-destructive/10 shrink-0"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border/40" />

      {/* Private Documents Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-display text-xs font-extrabold text-foreground flex items-center gap-2">
              <div className="grid size-7 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                <FileText className="size-4" />
              </div>
              <span>My Private Knowledge Documents ({documents.length})</span>
            </h4>
            <p className="text-xs text-muted-foreground mt-1">
              Upload PDF/TXT documents or paste resume/SOP text to include as private knowledge context in chats.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label className="inline-flex items-center gap-2 rounded-2xl border border-border/80 bg-background/80 hover:bg-muted px-4 py-2.5 text-xs font-bold text-foreground cursor-pointer transition-colors shadow-xs">
              <Upload className="size-4 text-primary" />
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
              className="h-10 rounded-2xl border-border/80 text-xs font-bold gap-2 px-4"
            >
              <FilePlus className="size-4 text-primary" />
              <span>Paste Text</span>
            </Button>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground border-2 border-dashed border-border/70 rounded-3xl p-8 bg-muted/10">
            <FileText className="size-10 mx-auto mb-3 text-primary opacity-40" />
            <p className="font-extrabold text-foreground text-sm">No private knowledge documents attached</p>
            <p className="mt-1 text-xs">Upload your resume, SOP draft, or transcript to give your AI Advisor context.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-2xl border border-border/70 bg-background/80 p-4 text-xs space-y-3 shadow-xs hover:border-primary/40 transition-all hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                      <FileText className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="font-extrabold text-foreground truncate block">{doc.name}</span>
                      <span className="text-[10px] text-muted-foreground font-medium">
                        {doc.content.length.toLocaleString()} characters
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteDoc(doc.id)}
                    className="p-1.5 text-muted-foreground hover:text-destructive transition-colors cursor-pointer rounded-xl hover:bg-destructive/10"
                    title="Delete document"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <p className="text-[11px] text-muted-foreground line-clamp-3 bg-muted/40 p-3 rounded-xl font-mono leading-relaxed">
                  {doc.content}
                </p>

                <div className="text-[10px] text-muted-foreground font-medium border-t border-border/40 pt-2.5 flex items-center justify-between">
                  <span>Added {new Date(doc.createdAt).toLocaleDateString()}</span>
                  <span className="text-emerald-400 font-extrabold flex items-center gap-1">
                    <Lock className="size-3" /> Private Active
                  </span>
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
                <span>Add Private Document</span>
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
                  placeholder="e.g. My Resume & Academic Honors 2026"
                  className="h-10 rounded-xl"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground mb-1 block">Document Text Content</label>
                <textarea
                  value={newDocContent}
                  onChange={(e) => setNewDocContent(e.target.value)}
                  rows={6}
                  placeholder="Paste resume experience, SOP draft, or transcript details..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-xs text-foreground focus:border-primary outline-none font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} className="rounded-xl">
                Cancel
              </Button>
              <Button size="sm" onClick={addManualDoc} className="rounded-xl px-5 font-bold">
                Save Private Document
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
