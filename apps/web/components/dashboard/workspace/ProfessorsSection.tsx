"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Beaker, BookOpen, ChevronDown, ChevronUp, ExternalLink, GraduationCap, Link2, Mail, MapPin, Pencil, Phone, Plus, SlidersHorizontal, Trash2, Users, X, FlaskConical } from "lucide-react";
import { COUNTRIES, PROFESSOR_STATUSES } from "@finders/shared";
import { api } from "@/lib/api";
import type { ProfessorContact } from "@/lib/types";
import { Nothing, SideChoice, SideLabel, WithSide } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { CreatorCardSkeleton } from "@/components/ui/skeleton";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppLoadingState } from "@/components/ui/app-loading-state";
import { cn } from "@/lib/cn";
import { BOARD_CARDS_CLASS, BOARD_COLUMN_CLASS, BOARD_ROW_CLASS } from "@/components/dashboard/board-layout";

const STATUS_META: Record<
  (typeof PROFESSOR_STATUSES)[number],
  { label: string; tone: "muted" | "primary" | "amber" | "emerald"; color: string; bg: string }
> = {
  to_contact: { label: "To Contact", tone: "muted", color: "text-slate-600 dark:text-slate-300", bg: "bg-slate-100 border-slate-300 dark:bg-slate-500/15 dark:border-slate-500/30" },
  contacted:   { label: "Contacted",    tone: "primary", color: "text-primary",                  bg: "bg-primary-soft border-primary-border" },
  waiting:     { label: "Waiting",      tone: "amber",   color: "text-amber-700 dark:text-amber-400",   bg: "bg-amber-50 border-amber-300 dark:bg-amber/10 dark:border-amber-500/30" },
  collaborating: { label: "Collaborating", tone: "primary", color: "text-primary", bg: "bg-primary-soft border-primary-border" },
};


const EMPTY = {
  name: "",
  title: "",
  university: "",
  department: "",
  lab_name: "",
  lab_link: "",
  email: "",
  phone: "",
  country: "",
  research_area: "",
  notes: "",
  status: "to_contact",
};

export function ProfessorsSection({ nav }: { nav: React.ReactNode }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [viewingProf, setViewingProf] = useState<ProfessorContact | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProfessorContact | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [activeTab, setActiveTab] = useState<string>("Basic Profile");

  const list = useQuery({
    queryKey: ["professors"],
    queryFn: () => api<ProfessorContact[]>("/professors"),
  });

  const defsQuery = useQuery({
    queryKey: ["tracker-definitions"],
    queryFn: () => api<{ definitions: any[]; sections: any[] }>("/trackers/definitions"),
  });

  const profDef = useMemo(() => {
    return (defsQuery.data?.definitions || []).find((d: any) => d.slug === "professors");
  }, [defsQuery.data]);

  const profSections = useMemo(() => {
    return (defsQuery.data?.sections || []).filter((s: any) => s.tracker_slug === "professors");
  }, [defsQuery.data]);

  const configuredTabs = useMemo(() => {
    const defaultTabs = ["Basic Profile", "Outreach & Research", "Links & References"];
    const customSubSections = Array.from(new Set(profSections.map((s: any) => s.sub_section || "General")));
    const set = new Set<string>();
    defaultTabs.forEach((t) => set.add(t));
    customSubSections.forEach((sub: any) => {
      const clean = String(sub).replace(/^[^\w\s&]+\s*/g, "").trim();
      set.add(clean || "General");
    });
    return Array.from(set);
  }, [profSections]);

  const availableStatusOptions = useMemo(() => {
    if (profDef?.pipeline_stages && Array.isArray(profDef.pipeline_stages) && profDef.pipeline_stages.length > 0) {
      return profDef.pipeline_stages.map((st: any) => {
        if (typeof st === "string") {
          const id = st.toLowerCase().replace(/[^a-z0-9]+/g, "_");
          return { id, label: st };
        }
        return { id: st.id || st.name.toLowerCase().replace(/[^a-z0-9]+/g, "_"), label: st.name };
      });
    }
    return PROFESSOR_STATUSES.map((s) => ({ id: s, label: STATUS_META[s]?.label || s }));
  }, [profDef]);

  const [groupBy, setGroupBy] = useState<"status" | "country" | "university">("status");

  const { bucketKeys, grouped } = useMemo(() => {
    const items = list.data ?? [];

    if (groupBy === "status") {
      const map: Record<string, ProfessorContact[]> = {};
      for (const opt of availableStatusOptions) {
        map[opt.id] = [];
      }
      for (const p of items) {
        const key = p.status || availableStatusOptions[0]?.id || "to_contact";
        if (!map[key]) map[key] = [];
        map[key].push(p);
      }
      return { bucketKeys: availableStatusOptions.map((o: { id: string }) => o.id), grouped: map };
    }

    // Generic grouping by country or university
    const key = groupBy === "country" ? "country" : "university";
    const map: Record<string, ProfessorContact[]> = {};
    for (const p of items) {
      const val = (p[key as keyof ProfessorContact] as string | undefined)?.trim() || "Unspecified";
      if (!map[val]) map[val] = [];
      map[val].push(p);
    }
    // Sort alphabetically, Unspecified last
    const keys = Object.keys(map).sort((a, b) => {
      if (a === "Unspecified") return 1;
      if (b === "Unspecified") return -1;
      return a.localeCompare(b);
    });
    return { bucketKeys: keys, grouped: map };
  }, [list.data, groupBy, availableStatusOptions]);

  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [editingStages, setEditingStages] = useState<Array<{ id: string; name: string }>>([]);
  const [newStageName, setNewStageName] = useState("");
  const [savingStages, setSavingStages] = useState(false);

  function openStageConfig() {
    const current = availableStatusOptions.map((opt: { id: string; label: string }) => ({
      id: opt.id,
      name: opt.label,
    }));
    setEditingStages(current);
    setNewStageName("");
    setStageModalOpen(true);
  }

  async function saveStageConfig() {
    setSavingStages(true);
    try {
      await api("/trackers/admin/definitions", {
        method: "POST",
        body: JSON.stringify({
          slug: "professors",
          title: profDef?.title || "Professor Tracker",
          description: profDef?.description || "Labs, emails, and outreach status in one CRM.",
          icon: profDef?.icon || "graduation-cap",
          pipeline_stages: editingStages,
        }),
      });
      toast.success("Professor pipeline stages updated!");
      await qc.invalidateQueries({ queryKey: ["tracker-definitions"] });
      await qc.invalidateQueries({ queryKey: ["professors"] });
      setStageModalOpen(false);
    } catch {
      toast.error("Failed to save pipeline stages.");
    } finally {
      setSavingStages(false);
    }
  }

  function startCreate() {
    setEditing(null);
    setForm(EMPTY);
    setActiveTab(configuredTabs[0] || "Basic Profile");
    setOpen(true);
  }

  function startEdit(row: ProfessorContact) {
    setEditing(row.id);
    setForm({
      name: row.name ?? "",
      title: row.title ?? "",
      university: row.university ?? "",
      department: row.department ?? "",
      lab_name: row.lab_name ?? "",
      lab_link: row.lab_link ?? "",
      email: row.email ?? "",
      phone: row.phone ?? "",
      country: row.country ?? "",
      research_area: row.research_area ?? "",
      notes: row.notes ?? "",
      status: row.status ?? availableStatusOptions[0]?.id ?? "to_contact",
    });
    setActiveTab(configuredTabs[0] || "Basic Profile");
    setOpen(true);
  }

  async function save() {
    if (!form.name.trim()) {
      toast.error("Professor name is required");
      return;
    }
    try {
      if (editing) {
        await api(`/professors/${editing}`, { method: "PATCH", body: JSON.stringify(form) });
        toast.success("Contact updated");
      } else {
        await api("/professors", { method: "POST", body: JSON.stringify(form) });
        toast.success("Professor saved");
      }
      setOpen(false);
      await qc.invalidateQueries({ queryKey: ["professors"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save contact");
    }
  }

  return (
    <WithSide
      label="Trackers and filters"
      side={
        <>
          {nav}
          <SideLabel>Group by</SideLabel>
          {([["status", "Step"], ["country", "Country"], ["university", "University"]] as const).map(([mode, label]) => <SideChoice key={mode} on={groupBy === mode} label={label} onClick={() => setGroupBy(mode)} />)}
        </>
      }
    >
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground"><span className="font-semibold tabular-nums text-foreground">{list.data?.length ?? 0}</span> {list.data?.length === 1 ? "professor" : "professors"}</p>
        <Button onClick={startCreate}><Plus className="size-4" /> Add professor</Button>
      </div>

      {/* IN-PAGE TRACKER FORM CONTAINER (NO MODAL OVERLAY) */}
      {open && (
        <div className="rounded-2xl border border-primary-border bg-card p-6 space-y-6 animate-in fade-in duration-200">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border/40 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary">
                <GraduationCap className="size-4" />
              </span>
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  {editing ? "Edit this professor" : "New professor"}
                </h3>
                <p className="text-[13px] text-muted-foreground">Only the name is needed. You can fill in the rest later.</p>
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
              let Icon = Users;
              if (tabLabel.includes("Basic")) Icon = Users;
              else if (tabLabel.includes("Outreach") || tabLabel.includes("Research")) Icon = Mail;
              else if (tabLabel.includes("Links") || tabLabel.includes("References")) Icon = Link2;

              return (
                <button
                  key={tabLabel}
                  type="button"
                  onClick={() => setActiveTab(tabLabel)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer select-none",
                    activeTab === tabLabel
                      ? "bg-primary text-primary-foreground "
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
                <Field label="Professor Name *">
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Dr. Jane Doe"
                  />
                </Field>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Title / Position">
                    <Input
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="Associate Professor"
                    />
                  </Field>
                  <Field label="Outreach Status">
                    <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      {availableStatusOptions.map((opt: { id: string; label: string }) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="University / Institution">
                    <Input
                      value={form.university}
                      onChange={(e) => setForm({ ...form, university: e.target.value })}
                      placeholder="MIT, Oxford, Stanford…"
                    />
                  </Field>
                  <Field label="Department">
                    <Input
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                      placeholder="Computer Science, Biology…"
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Email Address">
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="professor@university.edu"
                    />
                  </Field>
                  <Field label="Country">
                    <Select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
                      <option value="">Any / unspecified</option>
                      {COUNTRIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </div>
            )}

            {(activeTab.includes("Outreach") || activeTab === "outreach") && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Research Area / Keywords">
                    <Input
                      value={form.research_area}
                      onChange={(e) => setForm({ ...form, research_area: e.target.value })}
                      placeholder="Machine learning, public health…"
                    />
                  </Field>
                  <Field label="Lab / Research Group">
                    <Input
                      value={form.lab_name}
                      onChange={(e) => setForm({ ...form, lab_name: e.target.value })}
                      placeholder="AI Safety Lab, BioMed Lab…"
                    />
                  </Field>
                </div>
                <Field label="Phone / WhatsApp">
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                  />
                </Field>
                <Field label="Email Draft & Outreach Log Notes">
                  <Textarea
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Last email, intro via, funding fit, follow-up date…"
                    rows={4}
                  />
                </Field>
              </div>
            )}

            {(activeTab.includes("Links") || activeTab === "links") && (
              <div className="space-y-4">
                <Field label="Faculty / Lab Web Page">
                  <Input
                    value={form.lab_link}
                    onChange={(e) => setForm({ ...form, lab_link: e.target.value })}
                    placeholder="https://lab.university.edu"
                  />
                </Field>
              </div>
            )}
          </div>

          {/* Actions - Bottom Right Save Button Only */}
          <div className="flex items-center justify-end border-t border-border/40 pt-4">
            <Button
              onClick={() => void save()}
              className="rounded-xl px-8 h-10 text-[13px] font-semibold bg-primary text-primary-foreground transition-colors"
            >
              Save
            </Button>
          </div>
        </div>
      )}

      {/* GROUPED VERTICAL KANBAN BOARD VIEW */}
      {list.isLoading ? (
        <AppLoadingState title="Opening your professors" description="One moment." />
      ) : !(list.data?.length) ? (
        <div className="dash-panel flex min-h-80 rounded-2xl border border-border bg-card p-3"><Nothing icon={GraduationCap} title="No professors yet" action={<Button onClick={startCreate}><Plus className="size-4" /> Add the first one</Button>}>Keep their lab page, email and your notes together, before you write to them.</Nothing></div>
      ) : (
        <div className={BOARD_ROW_CLASS}>
          {bucketKeys.map((bucketKey: string) => {
            const items = grouped[bucketKey] ?? [];
            const isStatusMode = groupBy === "status";
            const meta = isStatusMode
              ? (STATUS_META[bucketKey as keyof typeof STATUS_META] || {
                  label: availableStatusOptions.find((o: { id: string; label: string }) => o.id === bucketKey)?.label || bucketKey,
                  color: "text-primary",
                  bg: "bg-primary-soft border-primary-border",
                  tone: "primary",
                })
              : null;
            const bucketLabel = isStatusMode ? (meta?.label ?? bucketKey) : bucketKey;

            return (
              <div
                key={bucketKey}
                className={cn(
                  BOARD_COLUMN_CLASS,
                  "border-border"
                )}
              >
                {/* Column header */}
                <div className={cn(
                  "mb-3 flex items-center justify-between rounded-2xl px-3 py-2 border",
                  isStatusMode && meta ? meta.bg : "bg-muted/40 border-border/50",
                )}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={cn("size-2.5 rounded-full shrink-0", isStatusMode ? {
                      "bg-slate-400": bucketKey === "to_contact",
                      "bg-primary": bucketKey === "contacted",
                      "bg-amber-400": bucketKey === "waiting",
                      "bg-emerald-400": bucketKey === "collaborating",
                    } : "bg-primary/60")} />
                    <h4 className={cn(
                      "text-[13px] font-semibold truncate",
                      isStatusMode && meta ? meta.color : "text-foreground",
                    )}>
                      {bucketLabel}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={cn(
                      "rounded-full px-2 py-0.5 text-[13px] font-semibold",
                      isStatusMode && meta ? `${meta.bg} ${meta.color}` : "bg-muted text-muted-foreground",
                    )}>
                      {items.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (isStatusMode) setForm({ ...EMPTY, status: bucketKey });
                        else setForm(EMPTY);
                        setEditing(null);
                        setOpen(true);
                      }}
                      className="grid size-6 place-items-center rounded-lg bg-background hover:bg-background text-foreground transition cursor-pointer border border-border/40"
                      title={`Add professor to ${bucketLabel}`}
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                </div>

                {/* Column content */}
                <div className={BOARD_CARDS_CLASS}>
                  {items.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border/40 py-10 text-center">
                      <p className="text-[13px] text-muted-foreground">No professors in this stage</p>
                    </div>
                  ) : (
                    items.map((row) => (
                      <article
                        key={row.id}
                        onClick={() => setViewingProf(row)}
                        className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-3.5 transition-colors hover:border-primary-border cursor-pointer space-y-2.5"
                      >
                        {/* Top row: avatar + info */}
                        <div className="flex items-center gap-3">
                          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-base font-semibold text-primary">
                            {row.name.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-sm font-semibold leading-tight text-foreground group-hover:text-primary transition-colors block line-clamp-1">
                              {row.name}
                            </span>
                            {(row.title || row.university) && (
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                {[row.title, row.university].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Meta pills */}
                        {(row.lab_name || row.department || row.country || row.research_area) && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {row.lab_name && (
                              <span className="inline-flex items-center gap-0.5 rounded-md bg-muted/60 px-1.5 py-0.5 text-xs font-semibold text-muted-foreground">
                                <Beaker className="size-2.5 text-primary" /> {row.lab_name}
                              </span>
                            )}
                            {row.department && (
                              <span className="inline-flex items-center gap-0.5 rounded-md bg-muted/60 px-1.5 py-0.5 text-xs font-semibold text-muted-foreground">
                                <BookOpen className="size-2.5" /> {row.department}
                              </span>
                            )}
                            {row.country && (
                              <span className="inline-flex items-center gap-0.5 rounded-md bg-muted/60 px-1.5 py-0.5 text-xs font-semibold text-muted-foreground">
                                <MapPin className="size-2.5" /> {row.country}
                              </span>
                            )}
                            {row.research_area && (
                              <span className="inline-flex items-center gap-0.5 rounded-md bg-muted/60 px-1.5 py-0.5 text-xs font-semibold text-muted-foreground line-clamp-1">
                                <FlaskConical className="size-3 shrink-0" /> {row.research_area}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Contact links */}
                        {(row.email || row.phone || row.lab_link) && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border/40 pt-2">
                            {row.email && (
                              <a href={`mailto:${row.email}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-xs font-semibold text-muted-foreground hover:text-primary hover:border-primary-border transition-colors">
                                <Mail className="size-2.5" /> {row.email}
                              </a>
                            )}
                            {row.phone && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                                <Phone className="size-2.5" /> {row.phone}
                              </span>
                            )}
                            {row.lab_link && (
                              <a href={row.lab_link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 rounded-md bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary hover:bg-primary-muted transition-colors">
                                <ExternalLink className="size-2.5" /> Lab ↗
                              </a>
                            )}
                          </div>
                        )}

                        {/* Notes */}
                        {row.notes && (
                          <p className="mt-2 line-clamp-1 rounded-lg bg-muted/30 px-2.5 py-1.5 text-xs text-muted-foreground">{row.notes}</p>
                        )}

                        {/* Footer: status switcher + edit + delete */}
                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/40 pt-2">
                          <div className="flex flex-wrap gap-1">
                            {availableStatusOptions.filter((opt: { id: string }) => opt.id !== row.status).slice(0, 2).map((opt: { id: string; label: string }) => {
                              const sMeta = STATUS_META[opt.id as keyof typeof STATUS_META] || {
                                label: opt.label,
                                bg: "bg-primary-soft border-primary-border",
                                color: "text-primary",
                              };
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  title={`Move to ${opt.label}`}
                                  className={cn(
                                    "rounded-md border px-1.5 py-0.5 text-xs font-semibold transition-colors hover:opacity-80 cursor-pointer",
                                    sMeta.bg,
                                    sMeta.color,
                                  )}
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    await api(`/professors/${row.id}`, {
                                      method: "PATCH",
                                      body: JSON.stringify({ status: opt.id }),
                                    });
                                    toast.success(`Moved to ${opt.label}`);
                                    await qc.invalidateQueries({ queryKey: ["professors"] });
                                  }}
                                >
                                  → {opt.label}
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startEdit(row);
                              }}
                              className="grid size-7 place-items-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground hover:border-primary-border hover:text-primary transition-colors cursor-pointer"
                              title="Edit Contact"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(row);
                              }}
                              className="grid size-7 place-items-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground hover:border-urgent/40 hover:text-urgent transition-colors cursor-pointer"
                              title="Delete Contact"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* STAGE / STATUS CONFIGURATION MODAL */}
      <Dialog open={stageModalOpen} onOpenChange={setStageModalOpen}>
        <DialogContent className="max-w-md rounded-2xl border-border bg-card p-6 space-y-4">
          <DialogHeader className="border-b border-border/40 pb-3">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
              <SlidersHorizontal className="size-4 text-primary" />
              <span>Configure Professor Pipeline Stages</span>
            </DialogTitle>
          </DialogHeader>

          <p className="text-[13px] text-muted-foreground">
            Customize the status options / pipeline columns for tracking professor contacts.
          </p>

          {/* Stage list with reordering, rename, and delete */}
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {editingStages.map((st: { id: string; name: string }, idx: number) => (
              <div key={idx} className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/30 p-2 text-[13px]">
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const arr = [...editingStages];
                      const temp = arr[idx];
                      arr[idx] = arr[idx - 1];
                      arr[idx - 1] = temp;
                      setEditingStages(arr);
                    }}
                    className="text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronUp className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === editingStages.length - 1}
                    onClick={() => {
                      const arr = [...editingStages];
                      const temp = arr[idx];
                      arr[idx] = arr[idx + 1];
                      arr[idx + 1] = temp;
                      setEditingStages(arr);
                    }}
                    className="text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronDown className="size-3" />
                  </button>
                </div>
                <Input
                  value={st.name}
                  onChange={(e) => {
                    const arr = [...editingStages];
                    arr[idx] = { ...arr[idx], name: e.target.value, id: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_") };
                    setEditingStages(arr);
                  }}
                  className="h-9 text-[13px] font-semibold rounded-lg flex-1"
                />
                {editingStages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setEditingStages(editingStages.filter((_: { id: string; name: string }, i: number) => i !== idx))}
                    className="text-muted-foreground hover:text-destructive p-1 rounded-lg hover:bg-destructive/10 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add new stage */}
          <div className="flex gap-2 pt-2 border-t border-border/40">
            <Input
              placeholder="New stage name (e.g. Interview Scheduled)..."
              value={newStageName}
              onChange={(e) => setNewStageName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const trimmed = newStageName.trim();
                  if (trimmed) {
                    setEditingStages([
                      ...editingStages,
                      { id: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "_"), name: trimmed },
                    ]);
                    setNewStageName("");
                  }
                }
              }}
              className="h-9 text-[13px] rounded-xl flex-1"
            />
            <Button
              type="button"
              size="sm"
              onClick={() => {
                const trimmed = newStageName.trim();
                if (trimmed) {
                  setEditingStages([
                    ...editingStages,
                    { id: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "_"), name: trimmed },
                  ]);
                  setNewStageName("");
                }
              }}
              className="h-9 rounded-xl text-[13px] font-semibold px-3"
            >
              <Plus className="size-3.5 mr-1" /> Add Stage
            </Button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border/40">
            <Button variant="muted" size="sm" onClick={() => setStageModalOpen(false)} className="rounded-xl text-[13px]">
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={savingStages}
              onClick={() => void saveStageConfig()}
              className="rounded-xl px-5 font-semibold text-[13px] bg-primary text-primary-foreground"
            >
              {savingStages ? "Saving..." : "Save Pipeline Stages"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* VIEW-ONLY PROFESSOR DETAIL MODAL */}
      <Dialog open={Boolean(viewingProf)} onOpenChange={() => setViewingProf(null)}>
        {viewingProf && (
          <DialogContent className="max-w-xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border-border bg-card p-6 ">
            <DialogHeader className="shrink-0 border-b border-border/40 pb-4 flex flex-row items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-lg font-semibold text-primary">
                  {viewingProf.name.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="rounded-full bg-primary-soft px-3 py-0.5 text-[13px] font-semibold text-primary">
                      {availableStatusOptions.find((o: { id: string; label: string }) => o.id === viewingProf.status)?.label || viewingProf.status}
                    </span>
                    {viewingProf.country && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[13px] font-medium text-muted-foreground">
                        <MapPin className="size-3" /> {viewingProf.country}
                      </span>
                    )}
                  </div>
                  <DialogTitle className="text-xl font-semibold text-foreground">
                    {viewingProf.name}
                  </DialogTitle>
                  {(viewingProf.title || viewingProf.university) && (
                    <p className="text-[13px] text-muted-foreground mt-0.5 font-medium">
                      {[viewingProf.title, viewingProf.university, viewingProf.department].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewingProf(null)}
                className="grid size-8 place-items-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer shrink-0"
                title="Close Modal"
              >
                <X className="size-4" />
              </button>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto space-y-4 py-4 text-[13px]">
              {/* Contact Info Card */}
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-3">
                <h4 className="font-semibold text-foreground text-xs flex items-center gap-1.5">
                  <Mail className="size-3.5 text-primary" />
                  <span>Contact Channels & Links</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-muted-foreground block text-xs font-semibold">Email</span>
                    {viewingProf.email ? (
                      <a href={`mailto:${viewingProf.email}`} className="font-semibold text-primary hover:underline">
                        {viewingProf.email}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-xs font-semibold">Phone</span>
                    <span className="font-semibold text-foreground">{viewingProf.phone || "—"}</span>
                  </div>
                  {viewingProf.lab_name && (
                    <div>
                      <span className="text-muted-foreground block text-xs font-semibold">Lab Group</span>
                      <span className="font-semibold text-foreground">{viewingProf.lab_name}</span>
                    </div>
                  )}
                  {viewingProf.lab_link && (
                    <div>
                      <span className="text-muted-foreground block text-xs font-semibold">Faculty / Lab Website</span>
                      <a href={viewingProf.lab_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                        Visit Lab Webpage <ExternalLink className="size-3" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Research Focus */}
              {viewingProf.research_area && (
                <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2">
                  <h4 className="font-semibold text-foreground text-xs flex items-center gap-1.5">
                    <Beaker className="size-3.5 text-primary" />
                    <span>Research Focus & Keywords</span>
                  </h4>
                  <p className="text-[13px] text-foreground font-medium leading-relaxed">
                    {viewingProf.research_area}
                  </p>
                </div>
              )}

              {/* Outreach Log & Notes */}
              {viewingProf.notes && (
                <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2">
                  <h4 className="font-semibold text-foreground text-xs">
                    Email draft and notes
                  </h4>
                  <p className="text-[13px] text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {viewingProf.notes}
                  </p>
                </div>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Professor Contact"
        body={`Are you sure you want to remove "${deleteTarget?.name}" from your tracker?`}
        confirmLabel="Delete Contact"
        danger
        onConfirm={async () => {
          if (!deleteTarget) return;
          await api(`/professors/${deleteTarget.id}`, { method: "DELETE" });
          toast.success("Contact removed");
          await qc.invalidateQueries({ queryKey: ["professors"] });
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
    </WithSide>
  );
}


function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}
