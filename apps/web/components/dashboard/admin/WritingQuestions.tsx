"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Copy, Globe2, Landmark, ListChecks, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { DEFAULT_QUESTIONS_KEY, type QuestionUse } from "@finders/shared";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Nothing, Panel, SideChoice, SideLabel, WithSide } from "@/components/dashboard/kit";

type Row = { id: string; fund: string; use: QuestionUse; question: string; hint: string; position: number };
type Data = { funds: Array<{ slug: string; name: string; fullName: string }>; builtin: Array<Omit<Row, "id" | "fund" | "position">>; questions: Row[] };
const KEY = ["admin-writing-questions"];
const USE_LABEL: Record<QuestionUse, string> = { both: "Essay and resume", essay: "Essay", resume: "Resume" };
const SELECT = "h-9 rounded-lg border border-input bg-card px-2.5 text-[13px] outline-none focus:border-primary";

// What the writing studio asks a student before it writes, for each fully funded fund. A fund
// without questions of its own uses the default list.
export function WritingQuestions() {
  const qc = useQueryClient();
  const data = useQuery({ queryKey: KEY, queryFn: () => api<Data>("/admin/writing-questions") });
  const [fund, setFund] = useState<string>(DEFAULT_QUESTIONS_KEY);
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  const all = data.data?.questions ?? [];
  const count = (slug: string) => all.filter((q) => q.fund === slug).length;
  const rows = all.filter((q) => q.fund === fund).sort((a, b) => a.position - b.position);
  const isDefault = fund === DEFAULT_QUESTIONS_KEY;
  const name = isDefault ? "Default questions" : (data.data?.funds.find((f) => f.slug === fund)?.fullName ?? fund);

  const copy = async () => {
    await api("/admin/writing-questions/copy-defaults", { method: "POST", body: JSON.stringify({ fund }) });
    toast.success("Questions added. Change them as you like.");
    void refresh();
  };
  const move = async (i: number, by: -1 | 1) => {
    const ids = rows.map((r) => r.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    qc.setQueryData<Data>(KEY, (d) => d && { ...d, questions: d.questions.map((q) => (ids.includes(q.id) ? { ...q, position: ids.indexOf(q.id) } : q)) });
    await api("/admin/writing-questions/order", { method: "PUT", body: JSON.stringify({ ids }) });
  };

  return (
    <WithSide
      label="Funds"
      side={
        <>
          <SideChoice on={isDefault} icon={Globe2} label="Default" note="Every other scholarship" count={count(DEFAULT_QUESTIONS_KEY) || undefined} onClick={() => setFund(DEFAULT_QUESTIONS_KEY)} />
          <SideLabel>Fully funded</SideLabel>
          {(data.data?.funds ?? []).map((f) => <SideChoice key={f.slug} on={fund === f.slug} icon={Landmark} label={f.name} count={count(f.slug)} onClick={() => setFund(f.slug)} />)}
        </>
      }
    >
      <Panel
        icon={ListChecks}
        title={name}
        note={isDefault ? "Asked for any scholarship whose fund has no questions of its own." : "Asked when a student writes for a scholarship from this fund. With none, students get the default questions."}
        action={<Button size="sm" onClick={() => void api("/admin/writing-questions", { method: "POST", body: JSON.stringify({ fund, question: "New question", use: "both" }) }).then(refresh)}><Plus className="size-4" /> Question</Button>}
      >
        {data.isLoading ? (
          <div className="h-48 animate-pulse rounded-xl bg-muted/50" />
        ) : rows.length === 0 ? (
          <div className="flex flex-col gap-4">
            <Nothing icon={ListChecks} title={isDefault ? "Using the built-in questions" : "No questions of its own yet"} action={<Button size="sm" variant="outline" onClick={() => void copy()}><Copy className="size-4" /> {isDefault ? "Edit these questions" : "Start from the default questions"}</Button>}>
              {isDefault ? "Students see the questions below. Copy them here to change them." : "Students writing for this fund get the default questions until you add some."}
            </Nothing>
            {isDefault && (
              <ol className="flex flex-col gap-2 text-sm">
                {data.data?.builtin.map((q, i) => <li key={i} className="rounded-lg bg-canvas px-3 py-2"><span className="font-medium">{q.question}</span> <span className="text-[12px] text-muted-foreground">· {USE_LABEL[q.use]}</span></li>)}
              </ol>
            )}
          </div>
        ) : (
          <ol className="flex flex-col gap-2.5">
            {rows.map((r, i) => <QuestionRow key={r.id} row={r} first={i === 0} last={i === rows.length - 1} onMove={(by) => void move(i, by)} onChanged={refresh} />)}
          </ol>
        )}
      </Panel>
    </WithSide>
  );
}

function QuestionRow({ row, first, last, onMove, onChanged }: { row: Row; first: boolean; last: boolean; onMove: (by: -1 | 1) => void; onChanged: () => void }) {
  const [q, setQ] = useState(row.question);
  const [hint, setHint] = useState(row.hint);
  const [use, setUse] = useState<QuestionUse>(row.use);
  const [saving, setSaving] = useState(false);
  const dirty = q !== row.question || hint !== row.hint || use !== row.use;
  return (
    <li className={cn("grid gap-2 rounded-xl border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_auto]", dirty ? "border-primary/60" : "border-border")}>
      <div className="flex min-w-0 flex-col gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Question" className="h-9 text-sm font-medium" />
        <Input value={hint} onChange={(e) => setHint(e.target.value)} aria-label="Hint" placeholder="A hint under the question (optional)" className="h-9 text-[13px]" />
      </div>
      <div className="flex flex-wrap items-start gap-1.5 sm:flex-col sm:items-end">
        <select className={SELECT} value={use} onChange={(e) => setUse(e.target.value as QuestionUse)} aria-label="Used for">
          {(Object.keys(USE_LABEL) as QuestionUse[]).map((u) => <option key={u} value={u}>{USE_LABEL[u]}</option>)}
        </select>
        <div className="flex gap-1">
          {dirty && <Button size="sm" disabled={saving || !q.trim()} onClick={async () => { setSaving(true); try { await api(`/admin/writing-questions/${row.id}`, { method: "PUT", body: JSON.stringify({ question: q, hint, use }) }); toast.success("Saved"); onChanged(); } catch (err) { toast.error(err instanceof Error ? err.message : "Not saved"); } finally { setSaving(false); } }}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}</Button>}
          <Button variant="ghost" size="sm" disabled={first} aria-label="Move up" onClick={() => onMove(-1)}><ArrowUp className="size-4" /></Button>
          <Button variant="ghost" size="sm" disabled={last} aria-label="Move down" onClick={() => onMove(1)}><ArrowDown className="size-4" /></Button>
          <Button variant="ghost" size="sm" aria-label="Delete" className="hover:text-destructive" onClick={() => void api(`/admin/writing-questions/${row.id}`, { method: "DELETE" }).then(onChanged)}><Trash2 className="size-4" /></Button>
        </div>
      </div>
    </li>
  );
}
