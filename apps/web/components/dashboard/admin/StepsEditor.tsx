"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, GripVertical, Lock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { withSteps, type Step } from "@/lib/tracker-steps";

type Props = {
  steps: Step[];
  /** Steps the site needs: they can be renamed and moved, not removed. */
  fixed?: string[];
  /** How many entries stand on each step. */
  use?: Record<string, number>;
  /** Names worth offering with one press. */
  ideas?: string[];
  onChange: (next: Step[], done: string) => void;
  onRemove: (step: Step) => void;
};
const small = "grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-25";

/** The steps of a tracker as a list you write in: click a name to change it, drag a row to move it, type below to add. */
export function StepsEditor({ steps, fixed = [], use = {}, ideas = [], onChange, onRemove }: Props) {
  const [after, setAfter] = useState<string | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [live, setLive] = useState<Step[] | null>(null);
  const rows = live ?? steps;
  const left = ideas.filter((x) => !steps.some((s) => s.name.toLowerCase() === x.toLowerCase()));

  function add(text: string, behind?: string) {
    const { next, added } = withSteps(steps, text, behind);
    if (!added.length) return void toast.error("That step is already there.");
    setAfter(null);
    onChange(next, added.length === 1 ? `${added[0]} added` : `${added.length} steps added`);
  }
  function rename(step: Step, name: string) {
    if (!name || name === step.name) return false;
    if (steps.some((x) => x.id !== step.id && x.name.toLowerCase() === name.toLowerCase())) return void toast.error(`${name} is already a step.`), false;
    onChange(steps.map((x) => (x.id === step.id ? { ...x, name } : x)), "Name changed");
    return true;
  }
  function move(from: number, to: number) {
    const next = [...steps];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next, `${steps[from].name} moved`);
  }
  function drop() {
    if (live && live.some((x, n) => x.id !== steps[n]?.id)) onChange(live, "Order saved");
    setDragged(null);
    setLive(null);
  }

  return (
    <div>
      <ol className="space-y-1.5">
        {rows.map((step, n) => {
          const locked = fixed.includes(step.id);
          return (
            <li
              key={step.id}
              onDragOver={(e) => {
                if (!dragged) return;
                e.preventDefault();
                if (dragged === step.id) return;
                const next = [...rows];
                next.splice(n, 0, ...next.splice(next.findIndex((x) => x.id === dragged), 1));
                setLive(next);
              }}
              onDrop={(e) => e.preventDefault()}
            >
              <div className={cn("flex items-center gap-1 rounded-xl border border-border bg-card py-1 pl-1.5 pr-1", dragged === step.id && "border-primary bg-primary-soft")}>
                <span
                  draggable
                  title="Drag to move"
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", step.id);
                    if (e.currentTarget.parentElement) e.dataTransfer.setDragImage(e.currentTarget.parentElement, 12, 20);
                    setDragged(step.id);
                  }}
                  onDragEnd={drop}
                  className="grid h-9 w-6 shrink-0 cursor-grab place-items-center text-muted-foreground active:cursor-grabbing max-sm:hidden"
                >
                  <GripVertical aria-hidden className="size-4" />
                </span>
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-md bg-primary text-[13px] font-semibold tabular-nums text-primary-foreground">{n + 1}</span>
                <input
                  key={step.name}
                  aria-label={`Name of step ${n + 1}`}
                  defaultValue={step.name}
                  maxLength={40}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.preventDefault();
                    if (e.key === "Escape") e.currentTarget.value = step.name;
                    if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
                  }}
                  onBlur={(e) => { if (!rename(step, e.currentTarget.value.trim())) e.currentTarget.value = step.name; }}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 text-sm font-medium outline-none hover:border-border focus:border-primary focus:bg-background"
                />
                {use[step.id] > 0 && <span className="shrink-0 px-1 text-[13px] tabular-nums text-muted-foreground" title="Entries of all students on this step">{use[step.id].toLocaleString("en-US")} here</span>}
                <button type="button" aria-label={`Add a step after ${step.name}`} title="Add a step after this one" onClick={() => setAfter(after === step.id ? null : step.id)} className={cn(small, "max-sm:hidden")}><Plus className="size-4" /></button>
                <button type="button" aria-label={`Move ${step.name} up`} disabled={n === 0} onClick={() => move(n, n - 1)} className={small}><ArrowUp className="size-4" /></button>
                <button type="button" aria-label={`Move ${step.name} down`} disabled={n === rows.length - 1} onClick={() => move(n, n + 1)} className={small}><ArrowDown className="size-4" /></button>
                {locked || steps.length === 1 ? (
                  <span role="img" aria-label="Always there" title="The site needs this step. You can rename it." className="grid size-9 shrink-0 place-items-center text-muted-foreground"><Lock className="size-4" /></span>
                ) : (
                  <button type="button" aria-label={`Remove ${step.name}`} onClick={() => onRemove(step)} className={cn(small, "hover:bg-destructive/10 hover:text-destructive")}><Trash2 className="size-4" /></button>
                )}
              </div>
              {after === step.id && <AddRow label={`New step after ${step.name}`} autoFocus onAdd={(text) => add(text, step.id)} onLeave={() => setAfter(null)} />}
            </li>
          );
        })}
      </ol>
      <AddRow label="New step" onAdd={(text) => add(text)} />
      {left.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-muted-foreground">Quick add</span>
          {left.map((x) => <button key={x} type="button" onClick={() => add(x)} className="flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-primary-soft px-2.5 text-[13px] font-medium text-primary hover:bg-primary hover:text-primary-foreground"><Plus className="size-3.5" /> {x}</button>)}
        </div>
      )}
    </div>
  );
}

function AddRow({ label, autoFocus, onAdd, onLeave }: { label: string; autoFocus?: boolean; onAdd: (text: string) => void; onLeave?: () => void }) {
  const [text, setText] = useState("");
  const field = useRef<HTMLInputElement>(null);
  function add(e?: FormEvent) {
    e?.preventDefault();
    if (!text.trim()) return;
    onAdd(text);
    setText("");
    field.current?.focus();
  }
  // Not a form of its own: this also stands inside the form for a new tracker.
  return (
    <div className="mt-1.5 flex gap-2">
      <Input
        ref={field}
        autoFocus={autoFocus}
        aria-label={label}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") add(e);
          if (e.key === "Escape") onLeave?.();
        }}
        placeholder="Type a step and press Enter"
        className="h-11 flex-1"
      />
      <Button type="button" className="h-11" disabled={!text.trim()} onClick={() => add()}><Plus className="size-4" /> Add</Button>
    </div>
  );
}
