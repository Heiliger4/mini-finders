"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  ExternalLink,
  FileCheck,
  FileText,
  GraduationCap,
  Kanban,
  LayoutList,
  Link2,
  Plus,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppLoadingState } from "@/components/ui/app-loading-state";
import {
  DOCUMENT_STATUSES,
  ESSAY_STATUSES,
  PRIORITIES,
  TRACKER_STATUSES,
} from "@finders/shared";
import { api } from "@/lib/api";
import type { ProfessorContact, TrackerRow } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/skeleton";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/card";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";
import { cn } from "@/lib/cn";
import { BOARD_CARDS_CLASS, BOARD_COLUMN_CLASS, BOARD_ROW_CLASS } from "@/components/dashboard/board-layout";

const STATUS_CONFIG: Record<
  (typeof TRACKER_STATUSES)[number],
  { label: string; headerColor: string; badgeColor: string; border: string }
> = {
  interested: {
    label: "Interested",
    headerColor: "bg-slate-100 text-slate-700 dark:bg-slate-500/10 dark:text-slate-300",
    badgeColor: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/20 dark:text-slate-200 dark:border-slate-500/30",
    border: "border-slate-300 dark:border-slate-500/30",
  },
  preparing: {
    label: "Preparing",
    headerColor: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
    badgeColor: "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30",
    border: "border-blue-300 dark:border-blue-500/30",
  },
  applied: {
    label: "Applied",
    headerColor: "bg-primary/15 text-primary",
    badgeColor: "bg-primary/20 text-primary border-primary/40",
    border: "border-primary/30",
  },
  interview: {
    label: "Interview",
    headerColor: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400",
    badgeColor: "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30",
    border: "border-amber-300 dark:border-amber-500/30",
  },
  accepted: {
    label: "Accepted",
    headerColor: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30",
    border: "border-emerald-300 dark:border-emerald-500/30",
  },
  rejected: {
    label: "Rejected",
    headerColor: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
    badgeColor: "bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30",
    border: "border-rose-300 dark:border-rose-500/30",
  },
};

const PRIORITY_TONE: Record<string, "muted" | "primary" | "amber" | "urgent"> = {
  low: "muted",
  medium: "primary",
  high: "amber",
  urgent: "urgent",
};

interface ExtendedNotesData {
  essay_url?: string;
  essay_prompt?: string;
  target_term?: string;
  application_fee?: string;
  fee_waived?: boolean;
  user_notes?: string;
  checklist?: {
    transcript?: boolean;
    resume?: boolean;
    test_scores?: boolean;
    recs?: boolean;
  };
}

function parseNotes(rawNotes?: string | null): ExtendedNotesData {
  if (!rawNotes) return {};
  try {
    if (rawNotes.trim().startsWith("{")) {
      return JSON.parse(rawNotes) as ExtendedNotesData;
    }
  } catch {
    // Return text fallback
  }
  return { user_notes: rawNotes };
}

function serializeNotes(data: ExtendedNotesData): string {
  if (!data.essay_url && !data.essay_prompt && !data.target_term && !data.application_fee && !data.fee_waived && !data.checklist && data.user_notes) {
    return data.user_notes;
  }
  return JSON.stringify(data);
}

function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

// Strict URL Validator - Rejects single-word gibberish like WDEQWDEQWEDCW or DSFSDFEWWEFE
function isValidUrl(rawUrl: string): boolean {
  const url = rawUrl.trim();
  if (!url) return false;
  const domainPattern = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/;
  if (!domainPattern.test(url)) return false;
  try {
    const full = url.startsWith("http") ? url : `https://${url}`;
    const parsed = new URL(full);
    return Boolean(parsed.hostname && parsed.hostname.includes("."));
  } catch {
    return false;
  }
}

// Strict Numeric / Amount Validator - Rejects text gibberish like sfgdfsgdf
function isValidAmount(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true;
  const hasDigit = /\d/.test(trimmed);
  const isKeyword = /^(full\s*tuition|stipend|grant|free|waived)$/i.test(trimmed);
  return hasDigit || isKeyword;
}

// Strict Application Fee Validator - Accepts only numbers (e.g. 75, $75, 0)
function isValidFee(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true;
  return /^[\$]?\d+(\.\d{1,2})?$/.test(trimmed);
}

const EMPTY_FORM = {
  scholarship_title: "",
  status: "interested",
  priority: "medium",
  deadline: "",
  applied_date: "",
  interview_date: "",
  result_date: "",
  amount: "",
  application_link: "",
  portal_link: "",
  professor_id: "",
  essay_status: "not_started",
  documents_status: "not_started",
  recommendation_letters: "not_started",
  // Extended Fields
  essay_url: "",
  essay_prompt: "",
  target_term: "Fall 2026",
  application_fee: "",
  fee_waived: false,
  user_notes: "",
  checklist: {
    transcript: false,
    resume: false,
    test_scores: false,
    recs: false,
  },
};

function dateInput(value?: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

interface FormErrors {
  scholarship_title?: string;
  amount?: string;
  application_fee?: string;
  application_link?: string;
  portal_link?: string;
  essay_url?: string;
}

export function ApplicationsSection() {
  const qc = useQueryClient();
  const [view, setView] = useState<"board" | "list">("board");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [viewingRow, setViewingRow] = useState<TrackerRow | null>(null);
  const [activeTab, setActiveTab] = useState<string>("📌 Basic & Funding");

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [deleteConfirmRow, setDeleteConfirmRow] = useState<TrackerRow | null>(null);

  const list = useQuery({ queryKey: ["tracker"], queryFn: () => api<TrackerRow[]>("/tracker") });
  const professors = useQuery({
    queryKey: ["professors"],
    queryFn: () => api<ProfessorContact[]>("/professors"),
  });

  const defsQuery = useQuery({
    queryKey: ["tracker-definitions"],
    queryFn: () => api<{ definitions: any[]; sections: any[] }>("/trackers/definitions"),
  });

  const appSections = useMemo(() => {
    return (defsQuery.data?.sections || []).filter((s: any) => s.tracker_slug === "applications");
  }, [defsQuery.data]);

  const configuredTabs = useMemo(() => {
    const defaultTabs = ["Basic & Funding", "Timeline & Dates", "Essay & Google Doc", "Checklist & Links"];
    const customSubSections = Array.from(new Set(appSections.map((s: any) => s.sub_section || "General")));
    const set = new Set<string>();
    defaultTabs.forEach((t) => set.add(t));
    customSubSections.forEach((sub: any) => {
      const clean = String(sub).replace(/^[^\w\s&]+\s*/g, "").trim();
      set.add(clean || "General");
    });
    return Array.from(set);
  }, [appSections]);

  const appDef = useMemo(() => {
    return (defsQuery.data?.definitions || []).find((d: any) => d.slug === "applications");
  }, [defsQuery.data]);

  const availableStatusOptions = useMemo(() => {
    if (appDef?.pipeline_stages && Array.isArray(appDef.pipeline_stages) && appDef.pipeline_stages.length > 0) {
      return appDef.pipeline_stages.map((st: any) => {
        if (typeof st === "string") {
          const id = st.toLowerCase().replace(/[^a-z0-9]+/g, "_");
          return { id, label: st };
        }
        return { id: st.id || st.name.toLowerCase().replace(/[^a-z0-9]+/g, "_"), label: st.name };
      });
    }
    return TRACKER_STATUSES.map((s) => ({ id: s, label: STATUS_CONFIG[s]?.label || s }));
  }, [appDef]);

  const grouped = useMemo(() => {
    const map: Record<string, TrackerRow[]> = {};
    for (const opt of availableStatusOptions) {
      map[opt.id] = [];
    }
    for (const row of list.data ?? []) {
      const key = row.status || availableStatusOptions[0]?.id || "interested";
      if (!map[key]) map[key] = [];
      map[key].push(row);
    }
    return map;
  }, [list.data, availableStatusOptions]);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setActiveTab(configuredTabs[0] || "📌 Basic & Funding");
    setOpen(true);
  }

  function startEdit(row: TrackerRow) {
    const ext = parseNotes(row.notes);
    setEditing(row.id);
    setErrors({});
    setActiveTab(configuredTabs[0] || "📌 Basic & Funding");
    setForm({
      scholarship_title: row.scholarship_title,
      status: row.status,
      priority: row.priority ?? "medium",
      deadline: dateInput(row.deadline),
      applied_date: dateInput(row.applied_date),
      interview_date: dateInput(row.interview_date),
      result_date: dateInput(row.result_date),
      amount: row.amount ?? "",
      application_link: row.application_link ?? "",
      portal_link: row.portal_link ?? "",
      professor_id: row.professor_id ?? "",
      essay_status: row.essay_status ?? "not_started",
      documents_status: row.documents_status ?? "not_started",
      recommendation_letters: row.recommendation_letters ?? "not_started",
      // Extended fields
      essay_url: ext.essay_url ?? "",
      essay_prompt: ext.essay_prompt ?? "",
      target_term: ext.target_term ?? "Fall 2026",
      application_fee: ext.application_fee ?? "",
      fee_waived: ext.fee_waived ?? false,
      user_notes: ext.user_notes ?? "",
      checklist: {
        transcript: ext.checklist?.transcript ?? false,
        resume: ext.checklist?.resume ?? false,
        test_scores: ext.checklist?.test_scores ?? false,
        recs: ext.checklist?.recs ?? false,
      },
    });
    setOpen(true);
  }

  function validate(currentForm = form): boolean {
    const errs: FormErrors = {};

    if (!currentForm.scholarship_title.trim()) {
      errs.scholarship_title = "Scholarship or program title is required.";
    }

    if (currentForm.amount.trim() && !isValidAmount(currentForm.amount)) {
      errs.amount = "Amount must contain numbers or funding terms (e.g. 50000 or $50,000).";
    }

    if (!currentForm.fee_waived && currentForm.application_fee.trim() && !isValidFee(currentForm.application_fee)) {
      errs.application_fee = "Fee must be a valid number (e.g., 75 or $75).";
    }

    if (currentForm.application_link.trim() && !isValidUrl(currentForm.application_link)) {
      errs.application_link = "Invalid website URL format (e.g., https://apply.university.edu).";
    }

    if (currentForm.portal_link.trim() && !isValidUrl(currentForm.portal_link)) {
      errs.portal_link = "Invalid portal URL format (e.g., https://portal.university.edu).";
    }

    if (currentForm.essay_url.trim() && !isValidUrl(currentForm.essay_url)) {
      errs.essay_url = "Invalid Google Doc link format (e.g., https://docs.google.com/document/d/...).";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  // Live Field Change Handler
  function updateField<K extends keyof typeof EMPTY_FORM>(key: K, value: (typeof EMPTY_FORM)[K]) {
    const nextForm = { ...form, [key]: value };
    setForm(nextForm);
    validate(nextForm);
  }

  async function save() {
    if (!validate()) {
      toast.error("Please fix all validation errors before saving.");
      return;
    }

    const serializedNotes = serializeNotes({
      essay_url: form.essay_url.trim() ? normalizeUrl(form.essay_url) : undefined,
      essay_prompt: form.essay_prompt,
      target_term: form.target_term,
      application_fee: form.application_fee,
      fee_waived: form.fee_waived,
      user_notes: form.user_notes,
      checklist: form.checklist,
    });

    const payload = {
      scholarship_title: form.scholarship_title.trim(),
      status: form.status,
      priority: form.priority,
      deadline: form.deadline || null,
      applied_date: form.applied_date || null,
      interview_date: form.interview_date || null,
      result_date: form.result_date || null,
      amount: form.amount ? form.amount.trim() : null,
      application_link: form.application_link ? normalizeUrl(form.application_link) : null,
      portal_link: form.portal_link ? normalizeUrl(form.portal_link) : null,
      professor_id: form.professor_id || null,
      essay_status: form.essay_status,
      documents_status: form.documents_status,
      recommendation_letters: form.recommendation_letters,
      notes: serializedNotes,
    };

    try {
      if (editing) {
        await api(`/tracker/${editing}`, { method: "PATCH", body: JSON.stringify(payload) });
        toast.success("Application updated successfully");
      } else {
        await api("/tracker", { method: "POST", body: JSON.stringify(payload) });
        toast.success("Application added to tracker");
      }
      setOpen(false);
      await qc.invalidateQueries({ queryKey: ["tracker"] });
      await qc.invalidateQueries({ queryKey: ["notifications"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save application");
    }
  }

  async function patch(id: string, data: Partial<TrackerRow>) {
    await api(`/tracker/${id}`, { method: "PATCH", body: JSON.stringify(data) });
    await qc.invalidateQueries({ queryKey: ["tracker"] });
    await qc.invalidateQueries({ queryKey: ["notifications"] });
  }


  return (
    <div className="space-y-6">
      {/* Clean Toolbar Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 pb-4">
        <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary shrink-0">
            <Sparkles className="size-3.5" />
            <span>Tracked: <strong>{list.data?.length ?? 0}</strong></span>
          </span>

          <div className="flex rounded-2xl border border-border/60 bg-card/80 p-1 shadow-sm backdrop-blur-md">
            <button
              onClick={() => setView("board")}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold transition-all cursor-pointer",
                view === "board" ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Kanban className="size-3.5" /> Board
            </button>
            <button
              onClick={() => setView("list")}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold transition-all cursor-pointer",
                view === "list" ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutList className="size-3.5" /> List
            </button>
          </div>
        </div>

        <Button size="sm" onClick={startCreate} className="h-10 w-full sm:w-auto rounded-xl px-5 font-bold shadow-md shadow-primary/20 transition-all active:scale-95">
          <Plus className="size-4" /> Add Application
        </Button>
      </div>

      {/* IN-PAGE TRACKER FORM CONTAINER (NO MODAL OVERLAY) */}
      {open && (
        <div className="rounded-3xl border border-primary/30 bg-card p-6 shadow-xl space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-border/40 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                <Sparkles className="size-4" />
              </span>
              <div>
                <h3 className="font-display text-lg font-extrabold text-foreground">{editing ? "Edit College Application" : "Track New Application"}</h3>
                <p className="text-xs text-muted-foreground">Fill in dates, requirements, essay draft links, and target details.</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid size-8 place-items-center rounded-xl border border-border/60 bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Sub-section Tab Buttons Row */}
          <div className="flex flex-wrap items-center gap-2 border-b border-border/40 pb-3">
            {configuredTabs.map((tabLabel) => {
              let Icon = Sparkles;
              if (tabLabel.includes("Basic")) Icon = Sparkles;
              else if (tabLabel.includes("Timeline") || tabLabel.includes("Dates")) Icon = Calendar;
              else if (tabLabel.includes("Essay") || tabLabel.includes("Doc")) Icon = FileText;
              else if (tabLabel.includes("Checklist") || tabLabel.includes("Links")) Icon = FileCheck;

              return (
                <button
                  key={tabLabel}
                  type="button"
                  onClick={() => setActiveTab(tabLabel)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer select-none",
                    activeTab === tabLabel
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                      : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted border border-border/40",
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{tabLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Form Fields for Active Sub-section Tab */}
          <div className="pt-1">
            {(activeTab.includes("Basic") || activeTab === "basic") && (
              <div className="space-y-4">
                <Field label="Scholarship / College Program *" error={errors.scholarship_title}>
                  <Input
                    value={form.scholarship_title}
                    onChange={(e) => updateField("scholarship_title", e.target.value)}
                    placeholder="e.g. Stanford Knight-Hennessy Fellowship or Oxford Rhodes"
                    className={cn(errors.scholarship_title && "border-urgent bg-urgent/5 focus:ring-urgent/20")}
                  />
                </Field>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Application Status">
                    <Select value={form.status} onChange={(e) => updateField("status", e.target.value)}>
                      {TRACKER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_CONFIG[s].label}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label="Priority Level">
                    <Select value={form.priority} onChange={(e) => updateField("priority", e.target.value)}>
                      {PRIORITIES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Target Term / Intake">
                    <Select value={form.target_term} onChange={(e) => updateField("target_term", e.target.value)}>
                      {["Fall 2026", "Spring 2027", "Fall 2027", "Winter 2027", "Summer 2026"].map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label="Grant / Award Amount ($)" error={errors.amount}>
                    <Input
                      value={form.amount}
                      inputMode="numeric"
                      onChange={(e) => {
                        const clean = e.target.value.replace(/[^0-9.,$ ]/g, "");
                        updateField("amount", clean);
                      }}
                      placeholder="e.g. 50000 or $50,000"
                      className={cn(errors.amount && "border-urgent bg-urgent/5 focus:ring-urgent/20")}
                    />
                  </Field>
                </div>

                <Field label="Application Fee ($)" error={errors.application_fee}>
                  <div className="space-y-2">
                    <Input
                      value={form.application_fee}
                      inputMode="decimal"
                      onChange={(e) => {
                        const clean = e.target.value.replace(/[^0-9.$]/g, "");
                        updateField("application_fee", clean);
                      }}
                      placeholder="e.g. 75"
                      disabled={form.fee_waived}
                      className={cn(errors.application_fee && "border-urgent bg-urgent/5 focus:ring-urgent/20")}
                    />
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-foreground select-none">
                      <input
                        type="checkbox"
                        checked={form.fee_waived}
                        onChange={(e) => updateField("fee_waived", e.target.checked)}
                        className="size-4 rounded accent-primary cursor-pointer"
                      />
                      Fee Waived?
                    </label>
                  </div>
                </Field>
              </div>
            )}

            {(activeTab.includes("Timeline") || activeTab === "timeline") && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Application Deadline">
                  <Input type="date" value={form.deadline} onChange={(e) => updateField("deadline", e.target.value)} />
                </Field>
                <Field label="Applied Date">
                  <Input type="date" value={form.applied_date} onChange={(e) => updateField("applied_date", e.target.value)} />
                </Field>
                <Field label="Interview Date">
                  <Input type="date" value={form.interview_date} onChange={(e) => updateField("interview_date", e.target.value)} />
                </Field>
                <Field label="Decision / Result Date">
                  <Input type="date" value={form.result_date} onChange={(e) => updateField("result_date", e.target.value)} />
                </Field>
              </div>
            )}

            {(activeTab.includes("Essay") || activeTab === "essay") && (
              <div className="space-y-4">
                <Field label="Essay Status">
                  <Select value={form.essay_status} onChange={(e) => updateField("essay_status", e.target.value)}>
                    {ESSAY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replaceAll("_", " ").toUpperCase()}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Google Doc Essay Draft Link" error={errors.essay_url}>
                  <div className="space-y-2">
                    <Input
                      value={form.essay_url}
                      onChange={(e) => updateField("essay_url", e.target.value)}
                      placeholder="https://docs.google.com/document/d/your-essay-id/edit"
                      className={cn(errors.essay_url && "border-urgent bg-urgent/5 focus:ring-urgent/20")}
                    />
                    {isValidUrl(form.essay_url) && (
                      <a
                        href={normalizeUrl(form.essay_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20 shrink-0 cursor-pointer shadow-xs"
                      >
                        <ExternalLink className="size-3.5" /> Open Doc
                      </a>
                    )}
                  </div>
                </Field>

                <Field label="Essay Topic / Prompt & Target Word Count">
                  <Textarea
                    value={form.essay_prompt}
                    onChange={(e) => updateField("essay_prompt", e.target.value)}
                    placeholder="e.g. Personal statement (650 words): Describe your academic journey and career objectives..."
                    rows={4}
                  />
                </Field>
              </div>
            )}

            {(activeTab.includes("Checklist") || activeTab === "checklist") && (
              <div className="space-y-4">
                <div>
                  <Label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">Application Requirements Checklist</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: "transcript", label: "Official Transcript" },
                      { key: "resume", label: "CV / Resume" },
                      { key: "test_scores", label: "Test Scores (GRE/TOEFL/IELTS)" },
                      { key: "recs", label: "Recommendation Letters" },
                    ].map((item) => {
                      const checked = Boolean(form.checklist[item.key as keyof typeof form.checklist]);
                      return (
                        <label
                          key={item.key}
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold cursor-pointer transition-all select-none",
                            checked ? "border-primary/40 bg-primary/10 text-primary" : "border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              updateField("checklist", { ...form.checklist, [item.key]: e.target.checked })
                            }
                            className="size-4 rounded accent-primary cursor-pointer"
                          />
                          <span>{item.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Linked Professor / Contact">
                    <Select value={form.professor_id} onChange={(e) => updateField("professor_id", e.target.value)}>
                      <option value="">None</option>
                      {(professors.data ?? []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {p.university ? ` · ${p.university}` : ""}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label="Documents Status">
                    <Select value={form.documents_status} onChange={(e) => updateField("documents_status", e.target.value)}>
                      {DOCUMENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.replaceAll("_", " ").toUpperCase()}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Application Link" error={errors.application_link}>
                    <Input
                      value={form.application_link}
                      onChange={(e) => updateField("application_link", e.target.value)}
                      placeholder="https://scholarship.org/apply"
                      className={cn(errors.application_link && "border-urgent bg-urgent/5 focus:ring-urgent/20")}
                    />
                  </Field>

                  <Field label="Portal Login Link" error={errors.portal_link}>
                    <Input
                      value={form.portal_link}
                      onChange={(e) => updateField("portal_link", e.target.value)}
                      placeholder="https://portal.university.edu/login"
                      className={cn(errors.portal_link && "border-urgent bg-urgent/5 focus:ring-urgent/20")}
                    />
                  </Field>
                </div>

                <Field label="Additional Notes & Reminders">
                  <Textarea
                    value={form.user_notes}
                    onChange={(e) => updateField("user_notes", e.target.value)}
                    placeholder="Add notes, log contacts, or reminders..."
                    rows={3}
                  />
                </Field>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end border-t border-border/40 pt-4">
            <Button onClick={() => void save()} className="rounded-xl px-6 text-xs font-bold shadow-md shadow-primary/20 bg-primary text-primary-foreground">
              Save
            </Button>
          </div>
        </div>
      )}

      {/* RENDER LIST OR BOARD */}
      {list.isLoading ? (
        <AppLoadingState title="Loading Application Tracker..." description="Fetching your scholarship and university applications..." />
      ) : !list.data?.length ? (
        <div className="rounded-3xl border border-dashed border-border py-16 text-center bg-card/40">
          <GraduationCap className="mx-auto size-10 text-primary opacity-60" />
          <p className="mt-3 font-display text-lg font-bold text-foreground">No Applications Tracked Yet</p>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
            Click &quot;Add Application&quot; above or click &quot;Track&quot; on any scholarship in the catalogue.
          </p>
        </div>
      ) : view === "board" ? (
        /* Kanban board: all status columns on one row that scrolls sideways */
        <div className={BOARD_ROW_CLASS}>
          {availableStatusOptions.map((opt: { id: string; label: string }) => {
            const status = opt.id;
            const items = grouped[status] ?? [];
            const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] || {
              label: opt.label,
              headerColor: "bg-primary/10 text-primary",
              badgeColor: "bg-primary/20 text-primary border-primary/30",
              border: "border-primary/30",
            };
            return (
              <div key={status} className={cn(BOARD_COLUMN_CLASS, cfg.border)}>
                <div className={cn("mb-3.5 flex items-center justify-between rounded-2xl px-3 py-2 border", cfg.badgeColor)}>
                  <p className="text-xs font-extrabold uppercase tracking-wider">{cfg.label}</p>
                  <span className="rounded-full bg-background/80 px-2 py-0.5 text-xs font-extrabold shadow-xs">
                    {items.length}
                  </span>
                </div>

                <div className={BOARD_CARDS_CLASS}>
                  {items.map((row) => {
                    const ext = parseNotes(row.notes);
                    const checklistCount = ext.checklist ? Object.values(ext.checklist).filter(Boolean).length : 0;
                    const hasValidDoc = ext.essay_url && isValidUrl(ext.essay_url);
                    const linkedProf = professors.data?.find((p) => p.id === row.professor_id);

                    return (
                      <div
                        key={row.id}
                        onClick={() => setViewingRow(row)}
                        className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition-all hover:border-primary/50 hover:shadow-md cursor-pointer space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-display font-bold text-sm text-foreground group-hover:text-primary transition text-left line-clamp-2 leading-tight block">
                              {row.scholarship_title}
                            </span>
                            {ext.target_term && (
                              <span className="text-[11px] font-semibold text-muted-foreground mt-0.5 block">
                                {ext.target_term}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startEdit(row);
                              }}
                              className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all cursor-pointer"
                              title="Edit Application"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirmRow(row);
                              }}
                              className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-urgent/10 hover:text-urgent transition-all cursor-pointer"
                              title="Delete Application"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Linked Professor / Advisor pill */}
                        {linkedProf && (
                          <div className="flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/5 px-2.5 py-1 text-[11px] font-bold text-primary">
                            <GraduationCap className="size-3.5 shrink-0" />
                            <span className="truncate">{linkedProf.name} {linkedProf.university ? `· ${linkedProf.university}` : ""}</span>
                          </div>
                        )}

                        {/* Key Info Pills */}
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <Badge tone={PRIORITY_TONE[row.priority ?? "medium"]}>{row.priority ?? "medium"}</Badge>
                          {row.amount && (
                            <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                              {row.amount}
                            </span>
                          )}
                          {ext.fee_waived ? (
                            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/30">
                              Fee Waived ✓
                            </span>
                          ) : ext.application_fee ? (
                            <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground border border-border/40">
                              Fee: ${ext.application_fee}
                            </span>
                          ) : null}
                          <DeadlineBadge deadline={row.deadline} />
                        </div>

                        {/* Essay & Document Statuses */}
                        {(row.essay_status || row.documents_status) && (
                          <div className="flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground font-semibold">
                            {row.essay_status && (
                              <span className="rounded-md bg-muted/60 px-2 py-0.5">
                                Essay: {row.essay_status.replaceAll("_", " ")}
                              </span>
                            )}
                            {row.documents_status && (
                              <span className="rounded-md bg-muted/60 px-2 py-0.5">
                                Docs: {row.documents_status.replaceAll("_", " ")}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Quick Action Links & Checklist */}
                        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/40 pt-2 text-[11px]">
                          {hasValidDoc && (
                            <a
                              href={normalizeUrl(ext.essay_url!)}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-md bg-primary/15 px-2 py-0.5 font-bold text-primary hover:bg-primary/25 cursor-pointer"
                            >
                              <FileText className="size-3" /> Essay Doc ↗
                            </a>
                          )}
                          {row.portal_link && isValidUrl(row.portal_link) && (
                            <a
                              href={normalizeUrl(row.portal_link)}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              <Link2 className="size-3" /> Portal ↗
                            </a>
                          )}
                          {row.application_link && isValidUrl(row.application_link) && (
                            <a
                              href={normalizeUrl(row.application_link)}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              <ExternalLink className="size-3" /> Link ↗
                            </a>
                          )}
                          {checklistCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 border border-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary">
                              <CheckCircle2 className="size-3" /> {checklistCount}/4 Ready
                            </span>
                          )}
                        </div>

                        {/* Notes preview if present */}
                        {ext.user_notes && (
                          <p className="text-[10px] text-muted-foreground bg-muted/30 p-2 rounded-xl line-clamp-2 italic font-medium">
                            💬 {ext.user_notes}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* DETAILED LIST TABLE VIEW */
        <div className="rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl shadow-xl">
          <div className="overflow-x-auto min-h-[340px] pb-12">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border/60 bg-muted/60 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <th className="px-6 py-4">Application Title</th>
                  <th className="px-4 py-4">Status & Priority</th>
                  <th className="px-4 py-4">Deadline</th>
                  <th className="px-4 py-4">Funding Amount</th>
                  <th className="px-4 py-4">Essay & Docs</th>
                  <th className="px-4 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {(list.data ?? []).map((row) => {
                  const ext = parseNotes(row.notes);
                  const hasValidDoc = ext.essay_url && isValidUrl(ext.essay_url);

                  return (
                    <tr
                      key={row.id}
                      onClick={() => setViewingRow(row)}
                      className="transition-colors hover:bg-primary/5 cursor-pointer"
                    >
                      <td className="px-6 py-4">
                        <span className="font-bold text-foreground hover:text-primary text-left text-sm">
                          {row.scholarship_title}
                        </span>
                        {ext.target_term && <p className="text-[11px] text-muted-foreground font-medium">{ext.target_term}</p>}
                      </td>

                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex flex-col gap-1.5">
                          <Select
                            value={row.status}
                            onChange={(e) => void patch(row.id, { status: e.target.value })}
                            className="h-8 text-xs font-bold rounded-xl"
                          >
                            {availableStatusOptions.map((opt: { id: string; label: string }) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </Select>
                          <Badge tone={PRIORITY_TONE[row.priority ?? "medium"]} className="w-fit">
                            {row.priority ?? "medium"}
                          </Badge>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <DeadlineBadge deadline={row.deadline} />
                      </td>

                      <td className="px-4 py-4 font-bold text-foreground">
                        {row.amount || <span className="text-muted-foreground font-normal text-xs">—</span>}
                      </td>

                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex flex-col gap-1 text-xs">
                          {hasValidDoc ? (
                            <a
                              href={normalizeUrl(ext.essay_url!)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-primary hover:underline cursor-pointer"
                            >
                              <FileText className="size-3.5" /> Google Doc ↗
                            </a>
                          ) : (
                            <span className="text-muted-foreground text-[11px] uppercase font-bold">
                              Essay: {row.essay_status?.replaceAll("_", " ") || "None"}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startEdit(row);
                            }}
                            className="grid size-8 place-items-center rounded-xl border border-border/60 bg-muted/50 text-muted-foreground hover:border-primary/40 hover:text-primary transition-all cursor-pointer"
                            title="Edit Application"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmRow(row);
                            }}
                            className="grid size-8 place-items-center rounded-xl border border-border/60 bg-muted/50 text-muted-foreground hover:border-urgent/40 hover:text-urgent transition-all cursor-pointer"
                            title="Delete Application"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW-ONLY APPLICATION DETAIL MODAL */}
      <Dialog open={Boolean(viewingRow)} onOpenChange={() => setViewingRow(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border-border bg-card p-6 shadow-2xl">
          {viewingRow && (() => {
            const ext = parseNotes(viewingRow.notes);
            const statusOpt = availableStatusOptions.find((o: { id: string; label: string }) => o.id === viewingRow.status);
            const statusLabel = statusOpt?.label || STATUS_CONFIG[viewingRow.status as keyof typeof STATUS_CONFIG]?.label || viewingRow.status;
            const checklistItems = ext.checklist ? Object.entries(ext.checklist) : [];

            return (
              <>
                <DialogHeader className="shrink-0 border-b border-border/40 pb-4 flex flex-row items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="rounded-full bg-primary/10 border border-primary/20 px-3 py-0.5 text-xs font-bold text-primary">
                        {statusLabel}
                      </span>
                      <Badge tone={PRIORITY_TONE[viewingRow.priority ?? "medium"]}>
                        {viewingRow.priority ?? "medium"} Priority
                      </Badge>
                    </div>
                    <DialogTitle className="font-display text-xl font-bold text-foreground">
                      {viewingRow.scholarship_title}
                    </DialogTitle>
                    {ext.target_term && (
                      <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                        Target Term: {ext.target_term}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setViewingRow(null)}
                    className="grid size-8 place-items-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer shrink-0"
                    title="Close Modal"
                  >
                    <X className="size-4" />
                  </button>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto space-y-5 py-4 text-xs">
                  {/* Timeline & Key Dates */}
                  <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3">
                    <h4 className="font-bold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <Calendar className="size-3.5 text-primary" />
                      <span>Timeline & Key Dates</span>
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Deadline</span>
                        <span className="font-bold text-foreground">{viewingRow.deadline ? new Date(viewingRow.deadline).toLocaleDateString() : "Not set"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Applied Date</span>
                        <span className="font-bold text-foreground">{viewingRow.applied_date ? new Date(viewingRow.applied_date).toLocaleDateString() : "—"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Interview Date</span>
                        <span className="font-bold text-foreground">{viewingRow.interview_date ? new Date(viewingRow.interview_date).toLocaleDateString() : "—"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Decision Date</span>
                        <span className="font-bold text-foreground">{viewingRow.result_date ? new Date(viewingRow.result_date).toLocaleDateString() : "—"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Financial & Funding Details */}
                  <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3">
                    <h4 className="font-bold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <DollarSign className="size-3.5 text-primary" />
                      <span>Funding & Financial Details</span>
                    </h4>
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Award Amount</span>
                        <span className="font-bold text-primary">{viewingRow.amount || "—"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Application Fee</span>
                        <span className="font-bold text-foreground">{ext.application_fee ? `$${ext.application_fee}` : "—"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Fee Waived</span>
                        <span className="font-bold text-foreground">{ext.fee_waived ? "Yes (Waived)" : "No"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Application Statuses & Linked Contact */}
                  {(viewingRow.essay_status || viewingRow.documents_status || viewingRow.recommendation_letters || viewingRow.professor_id) && (
                    <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3">
                      <h4 className="font-bold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <GraduationCap className="size-3.5 text-primary" />
                        <span>Statuses & Advisor Link</span>
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                        {viewingRow.professor_id && (
                          <div className="col-span-2 sm:col-span-3 pb-1 border-b border-border/30">
                            <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Linked Professor / Advisor</span>
                            <span className="font-bold text-primary">
                              {professors.data?.find((p) => p.id === viewingRow.professor_id)?.name || "Linked Contact"}
                              {professors.data?.find((p) => p.id === viewingRow.professor_id)?.university
                                ? ` (${professors.data?.find((p) => p.id === viewingRow.professor_id)?.university})`
                                : ""}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Essay Draft</span>
                          <span className="font-bold text-foreground capitalize">
                            {viewingRow.essay_status?.replaceAll("_", " ") || "Not started"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Documents</span>
                          <span className="font-bold text-foreground capitalize">
                            {viewingRow.documents_status?.replaceAll("_", " ") || "Not started"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Recommendation Letters</span>
                          <span className="font-bold text-foreground capitalize">
                            {viewingRow.recommendation_letters?.replaceAll("_", " ") || "Not started"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Essay & Links */}
                  {(ext.essay_url || ext.essay_prompt || viewingRow.application_link || viewingRow.portal_link) && (
                    <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3">
                      <h4 className="font-bold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <FileText className="size-3.5 text-primary" />
                        <span>Essay Drafts & Portal Links</span>
                      </h4>
                      {ext.essay_prompt && (
                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-semibold mb-0.5">Essay Prompt / Topic</span>
                          <p className="p-2.5 rounded-xl bg-background/60 border border-border/40 font-medium text-foreground text-xs leading-relaxed">
                            {ext.essay_prompt}
                          </p>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {ext.essay_url && isValidUrl(ext.essay_url) && (
                          <a
                            href={normalizeUrl(ext.essay_url)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-primary/15 px-3 py-1.5 font-bold text-primary hover:bg-primary/25 transition-colors"
                          >
                            <FileText className="size-3.5" /> Google Doc Draft ↗
                          </a>
                        )}
                        {viewingRow.application_link && isValidUrl(viewingRow.application_link) && (
                          <a
                            href={normalizeUrl(viewingRow.application_link)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-muted px-3 py-1.5 font-semibold text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <Link2 className="size-3.5" /> Application Link ↗
                          </a>
                        )}
                        {viewingRow.portal_link && isValidUrl(viewingRow.portal_link) && (
                          <a
                            href={normalizeUrl(viewingRow.portal_link)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-muted px-3 py-1.5 font-semibold text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <Link2 className="size-3.5" /> Portal Link ↗
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Requirements Checklist */}
                  {checklistItems.length > 0 && (
                    <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3">
                      <h4 className="font-bold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                        <CheckCircle2 className="size-3.5 text-primary" />
                        <span>Requirements Checklist</span>
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        {checklistItems.map(([key, isDone]) => (
                          <div key={key} className="flex items-center gap-2 p-2 rounded-xl bg-background/50 border border-border/40">
                            <span className={cn("size-2 rounded-full", isDone ? "bg-primary" : "bg-muted-foreground/40")} />
                            <span className="font-semibold capitalize text-foreground">{key.replace(/_/g, " ")}</span>
                            <span className={cn("ml-auto text-[10px] font-bold", isDone ? "text-primary" : "text-muted-foreground")}>
                              {isDone ? "Ready" : "Pending"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* User Notes */}
                  {ext.user_notes && (
                    <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-1.5">
                      <h4 className="font-bold text-foreground uppercase tracking-wider text-[11px]">Notes & Reminders</h4>
                      <p className="font-medium text-muted-foreground whitespace-pre-wrap text-xs leading-relaxed">
                        {ext.user_notes}
                      </p>
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        open={Boolean(deleteConfirmRow)}
        onOpenChange={(open) => !open && setDeleteConfirmRow(null)}
        title="Delete Application"
        description={`Are you sure you want to delete application "${deleteConfirmRow?.scholarship_title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={async () => {
          if (!deleteConfirmRow) return;
          await api(`/tracker/${deleteConfirmRow.id}`, { method: "DELETE" });
          toast.success("Application removed");
          await qc.invalidateQueries({ queryKey: ["tracker"] });
          setDeleteConfirmRow(null);
        }}
      />
    </div>
  );
}

function Field({
  label,
  children,
  error,
  className,
}: {
  label: string;
  children: ReactNode;
  error?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-xs font-bold text-foreground">{label}</Label>
      {children}
      {error && (
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-urgent mt-1 bg-urgent/10 border border-urgent/20 rounded-lg px-2.5 py-1">
          <AlertCircle className="size-3 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
