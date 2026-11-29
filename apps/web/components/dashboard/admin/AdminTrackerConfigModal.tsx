"use client";

import { useEffect, useState } from "react";
import { Plus, X, Layers, CheckSquare, Upload, Type, Hash, Calendar, Link2, AlignLeft, Sparkles, FileText, Globe, Tag, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { toast } from "sonner";

import { SelectField } from "@/components/ui/custom-select";

export const FIELD_TYPES = [
  { id: "Text", label: "Text (Single Line)", icon: Type },
  { id: "Rich Text Editor", label: "Rich Text Editor", icon: FileText },
  { id: "Select / Dropdown", label: "Select / Dropdown", icon: Layers },
  { id: "Multi-Select / Tags", label: "Multi-Select / Tags", icon: Tag },
  { id: "Number", label: "Number", icon: Hash },
  { id: "Currency ($)", label: "Currency ($)", icon: Hash },
  { id: "Checkbox", label: "Checkbox (Yes / No)", icon: CheckSquare },
  { id: "Date & Time", label: "Date & Time", icon: Calendar },
  { id: "Checklist", label: "Checklist", icon: CheckSquare },
  { id: "Link", label: "Link (with Rich Preview)", icon: Link2 },
  { id: "Text with Counter", label: "Text with Counter", icon: AlignLeft },
  { id: "Essay with AI Assistant", label: "Essay with AI Assistant", icon: Sparkles },
  { id: "Upload", label: "Upload / File Attachment", icon: Upload },
  { id: "Country / Location", label: "Country / Location Selector", icon: Globe },
  { id: "Email Address", label: "Email Address", icon: FileText },
];

export function AdminTrackerConfigModal({
  open,
  onOpenChange,
  trackerSlug,
  editSection,
  onSectionCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trackerSlug: string;
  editSection?: any | null;
  onSectionCreated: () => void;
}) {
  const [subSection, setSubSection] = useState(editSection?.sub_section || "Basic & Funding");
  const [name, setName] = useState(editSection?.name || "");
  const [description, setDescription] = useState(editSection?.description || "");
  const [fieldType, setFieldType] = useState(editSection?.field_type || "Text");
  const [optionsList, setOptionsList] = useState<string[]>(() => {
    if (Array.isArray(editSection?.options)) return editSection.options;
    if (typeof editSection?.options === "string" && editSection.options.trim()) {
      return editSection.options.split(",").map((s: string) => s.trim()).filter(Boolean);
    }
    return [""];
  });
  const [placeholder, setPlaceholder] = useState(editSection?.placeholder || "");
  const [required, setRequired] = useState(editSection?.required ?? false);
  const [isGroupBy, setIsGroupBy] = useState(editSection?.is_group_by ?? false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setSubSection(editSection?.sub_section || "Basic & Funding");
      setName(editSection?.name || "");
      setDescription(editSection?.description || "");
      setFieldType(editSection?.field_type || "Text");
      const initialOpts = Array.isArray(editSection?.options)
        ? editSection.options
        : typeof editSection?.options === "string" && editSection.options.trim()
        ? editSection.options.split(",").map((s: string) => s.trim()).filter(Boolean)
        : [""];
      setOptionsList(initialOpts.length > 0 ? initialOpts : [""]);
      setPlaceholder(editSection?.placeholder || "");
      setRequired(editSection?.required ?? false);
      setIsGroupBy(editSection?.is_group_by ?? false);
    }
  }, [open, editSection]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      const cleanedOpts = optionsList.map((o) => o.trim()).filter(Boolean);
      const parsedOptions =
        (fieldType === "Select / Dropdown" || fieldType === "Multi-Select / Tags") && cleanedOpts.length > 0
          ? cleanedOpts
          : null;

      if (editSection?.id) {
        await api(`/trackers/admin/sections/${editSection.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            sub_section: subSection.trim() || "General",
            name: name.trim(),
            description: description.trim() || undefined,
            field_type: fieldType,
            options: parsedOptions,
            placeholder: placeholder.trim() || undefined,
            required,
            is_group_by: isGroupBy,
          }),
        });
        toast.success(`Field "${name}" updated!`);
      } else {
        await api("/trackers/admin/sections", {
          method: "POST",
          body: JSON.stringify({
            tracker_slug: trackerSlug,
            sub_section: subSection.trim() || "General",
            name: name.trim(),
            description: description.trim() || undefined,
            field_type: fieldType,
            options: parsedOptions,
            placeholder: placeholder.trim() || undefined,
            required,
            is_group_by: isGroupBy,
          }),
        });
        toast.success(`Field "${name}" created!`);
      }

      onOpenChange(false);
      onSectionCreated();
    } catch {
      toast.error("Failed to save field configuration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px] max-h-[85vh] flex flex-col rounded-2xl border-border bg-card p-6 shadow-xl overflow-hidden">
        <DialogHeader className="shrink-0 flex flex-row items-center justify-between pb-3 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Plus className="size-5" />
            </div>
            <div>
              <DialogTitle className="font-display text-lg font-bold text-foreground">
                {editSection ? "Edit field configuration" : "Create new field"}
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                Define sub-section tab, field type, placeholders, and options.
              </p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-4 -mx-3.5">
            <div>
              <Label className="text-xs font-semibold">Sub-section (Form Tab)</Label>
              <Input
                disabled
                value={subSection}
                onChange={(e) => setSubSection(e.target.value)}
                placeholder="e.g. Basic & Funding, Timeline & Dates"
                className="mt-1 text-xs bg-muted/50 cursor-not-allowed opacity-80"
              />
              <p className="text-[10px] text-muted-foreground mt-1">Sub-section tab is fixed to the current tab column.</p>
            </div>

            <div>
              <Label className="text-xs font-semibold">Field Label / Title</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Scholarship / College Program"
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Description / Helper text</Label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Helper note displayed under field..."
                className="mt-1 text-xs resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold mb-1 block">Field Type</Label>
                <SelectField
                  value={fieldType}
                  onChange={(val) => setFieldType(val)}
                  options={FIELD_TYPES.map((t) => ({ value: t.id, label: t.label }))}
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Placeholder text</Label>
                <Input
                  value={placeholder}
                  onChange={(e) => setPlaceholder(e.target.value)}
                  placeholder="e.g. e.g. Stanford Knight-Hennessy..."
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            {(fieldType === "Select / Dropdown" || fieldType === "Multi-Select / Tags") && (
              <div className="space-y-2.5 rounded-xl border border-primary/20 bg-primary/5 p-3.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-foreground">
                    Dropdown Options ({optionsList.filter((o) => o.trim()).length})
                  </Label>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await api<{ definitions: any[] }>("/trackers/definitions");
                        const def = (res.definitions || []).find((d: any) => d.slug === trackerSlug);
                        let stageNames: string[] = [];
                        if (def?.pipeline_stages && Array.isArray(def.pipeline_stages)) {
                          stageNames = def.pipeline_stages
                            .map((s: any) => (typeof s === "string" ? s : s.name))
                            .filter(Boolean);
                        }
                        if (stageNames.length === 0) {
                          if (trackerSlug === "applications") {
                            stageNames = ["Interested", "Preparing", "Applied", "Interview", "Accepted", "Rejected"];
                          } else if (trackerSlug === "professors") {
                            stageNames = ["To Contact", "Contacted", "Waiting", "Collaborating"];
                          } else {
                            stageNames = ["To Do", "In Progress", "Completed"];
                          }
                        }
                        setOptionsList(stageNames);
                        toast.success("Loaded Group By stage options!");
                      } catch {
                        toast.error("Could not fetch tracker stages.");
                      }
                    }}
                    className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    🏷️ Pre-fill Group By Stages
                  </button>
                </div>

                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {optionsList.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-muted-foreground w-4 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      <Input
                        value={opt}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val.includes(",")) {
                            const parts = val.split(",").map((p) => p.trim());
                            const next = [...optionsList];
                            next.splice(idx, 1, ...parts);
                            setOptionsList(next);
                          } else {
                            const next = [...optionsList];
                            next[idx] = val;
                            setOptionsList(next);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const next = [...optionsList];
                            next.splice(idx + 1, 0, "");
                            setOptionsList(next);
                          }
                        }}
                        placeholder={`Option ${idx + 1} (e.g. Approved)`}
                        className="h-8 text-xs bg-background/80"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = optionsList.filter((_, i) => i !== idx);
                          setOptionsList(next.length > 0 ? next : [""]);
                        }}
                        disabled={optionsList.length === 1 && !optionsList[0]}
                        className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition shrink-0 cursor-pointer disabled:opacity-30"
                        title="Remove Option"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOptionsList([...optionsList, ""])}
                  className="w-full h-8 text-xs font-bold gap-1.5 border-dashed border-primary/40 text-primary hover:bg-primary/10 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  Add Option
                </Button>
              </div>
            )}

            {/* Required Field Toggle Switch */}
            <div className="flex items-center justify-between rounded-xl border border-border/80 bg-muted/40 p-3">
              <div>
                <p className="text-xs font-bold text-foreground">Required field</p>
                <p className="text-[11px] text-muted-foreground">Users must complete this field before submitting</p>
              </div>
              <button
                type="button"
                onClick={() => setRequired(!required)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                  required ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block size-5 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out ${
                    required ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="shrink-0 flex items-center justify-end gap-2 pt-3 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={loading || !name.trim()}>
              {loading ? "Saving..." : editSection ? "Save changes" : "Create field"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
