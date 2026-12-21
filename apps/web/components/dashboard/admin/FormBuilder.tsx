"use client";

import type { ReactNode } from "react";
import { Asterisk, CalendarDays, ChevronDown, ChevronRight, ChevronUp, Hash, Link2, ListChecks, ListFilter, Pencil, PenLine, Plus, SquareCheck, Trash2, Type, type LucideIcon } from "lucide-react";
import { Nothing, Panel } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export type Field = { id: string; name: string; field_type: string; required?: boolean; sub_section?: string; is_group_by?: boolean };
type Props = {
  icon: LucideIcon;
  title: string;
  note?: string;
  /** The steps an entry goes through, first to last. */
  stages?: string[];
  fields: Field[];
  actions?: ReactNode;
  /** Without a tab, the form asks for one. */
  onAdd: (tab?: string) => void;
  onEdit: (field: Field) => void;
  onDelete: (field: Field) => void;
  onMove: (tab: string, from: number, way: "up" | "down") => void;
  onRequired: (field: Field) => void;
};
const TYPES: [RegExp, LucideIcon][] = [[/essay|long/i, PenLine], [/date/i, CalendarDays], [/link|url/i, Link2], [/select|dropdown/i, ListFilter], [/checklist/i, ListChecks], [/checkbox/i, SquareCheck], [/number/i, Hash]];
const small = "grid size-9 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-25";

/** One form of the site, tab by tab, with the questions it asks. */
export function FormBuilder({ icon, title, note, stages = [], fields, actions, onAdd, onEdit, onDelete, onMove, onRequired }: Props) {
  const tabs = [...new Set(fields.map((f) => f.sub_section || "General"))];
  return (
    <Panel icon={icon} title={title} note={note} action={<div className="flex flex-wrap gap-2.5">{actions}<Button onClick={() => onAdd()}><Plus className="size-4" /> Add a field</Button></div>}>
      {stages.length > 0 && (
        <div className="mb-6">
          <p className="mb-2 text-[13px] font-medium text-muted-foreground">Steps</p>
          <ol className="flex flex-wrap items-center gap-1.5">
            {stages.map((s, n) => <li key={`${n}-${s}`} className="flex items-center gap-1.5">{n > 0 && <ChevronRight aria-hidden className="size-4 text-muted-foreground" />}<span className="flex h-10 items-center gap-2.5 rounded-lg bg-primary-soft pl-2 pr-3.5 text-sm font-medium text-primary"><span className="grid size-5 place-items-center rounded-md bg-primary text-[13px] font-semibold text-primary-foreground">{n + 1}</span>{s}</span></li>)}
          </ol>
        </div>
      )}
      {!fields.length ? <Nothing icon={ListChecks} title="No fields yet">Add the first question people answer here.</Nothing> : (
        <div className="-mb-4 columns-[19rem] gap-4">
          {tabs.map((tab) => {
            const list = fields.filter((f) => (f.sub_section || "General") === tab);
            return (
              <section key={tab} className="mb-4 break-inside-avoid rounded-2xl bg-canvas p-3">
                <div className="flex items-center justify-between gap-2 pb-2 pl-2">
                  <h3 className="min-w-0 text-sm font-semibold">{tab} <span className="ml-1 font-normal tabular-nums text-muted-foreground">{list.length}</span></h3>
                  <button type="button" aria-label={`Add a field to ${tab}`} title="Add a field here" onClick={() => onAdd(tab)} className={cn(small, "bg-card text-primary")}><Plus className="size-4" /></button>
                </div>
                <ul className="space-y-2">
                  {list.map((f, n) => {
                    const Icon = TYPES.find(([t]) => t.test(f.field_type))?.[1] ?? Type;
                    return (
                      <li key={f.id} className="rounded-xl bg-card p-3 shadow-[0_1px_2px_rgb(11_28_51/0.08)]">
                        <div className="flex items-start gap-3">
                          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><Icon className="size-4.5" /></span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold leading-snug">{f.name}</p>
                            <p className="mt-0.5 text-[13px] text-muted-foreground">{f.field_type}{f.is_group_by ? ". Sorts the board" : ""}</p>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center border-t border-border pt-2">
                          <button type="button" aria-pressed={Boolean(f.required)} onClick={() => onRequired(f)} className={cn("mr-auto flex h-9 cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium hover:bg-muted", f.required ? "text-primary" : "text-muted-foreground")}><Asterisk className="size-4" /> {f.required ? "Required" : "Optional"}</button>
                          <button type="button" aria-label={`Move ${f.name} up`} disabled={n === 0} onClick={() => onMove(tab, n, "up")} className={small}><ChevronUp className="size-4" /></button>
                          <button type="button" aria-label={`Move ${f.name} down`} disabled={n === list.length - 1} onClick={() => onMove(tab, n, "down")} className={small}><ChevronDown className="size-4" /></button>
                          <button type="button" aria-label={`Edit ${f.name}`} onClick={() => onEdit(f)} className={small}><Pencil className="size-4" /></button>
                          <button type="button" aria-label={`Delete ${f.name}`} onClick={() => onDelete(f)} className={cn(small, "hover:bg-destructive/10 hover:text-destructive")}><Trash2 className="size-4" /></button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
