"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PROFILE_FIELDS, PROFILE_FORMATS, PROFILE_KINDS, PROFILE_STAGES, type ProfileItem } from "@finders/shared";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Label, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Form = Omit<ProfileItem, "id" | "author_id">;
const BLANK: Form = { kind: "certificate", title: "", provider: "", summary: "", helps: "", url: "", stages: [], fields: [], format: "online", location: "", cost: "Free", free: true, duration: "", who: "", deadline: null, published: true };

/** Where staff post what appears on the "Build your profile" page. */
export function ProfileOpportunitiesTab({ community }: { community: string }) {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["profile-mine", community], queryFn: () => api<ProfileItem[]>(`/profile-opportunities/mine${community ? `?community=${community}` : ""}`) });
  const [form, setForm] = useState<Form | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [remove, setRemove] = useState<ProfileItem | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (next: Partial<Form>) => setForm((f) => (f ? { ...f, ...next } : f));
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["profile-mine"] }), qc.invalidateQueries({ queryKey: ["profile-opportunities"] })]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    try {
      await api(editing ? `/profile-opportunities/${editing}` : "/profile-opportunities", { method: editing ? "PATCH" : "POST", body: JSON.stringify({ ...form, community_id: community || undefined }) });
      toast.success(editing ? "Saved" : "Posted");
      setForm(null);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  if (form)
    return (
      <form onSubmit={save} className="space-y-6 rounded-xl border border-border bg-card p-5 md:p-6">
        <h2 className="text-lg font-semibold">{editing ? "Edit opportunity" : "Post an opportunity"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Row label="Type">
            <Select value={form.kind} onChange={(e) => set({ kind: e.target.value })}>
              {PROFILE_KINDS.map((k) => (
                <option key={k.id} value={k.id}>{k.one}</option>
              ))}
            </Select>
          </Row>
          <Row label="Organisation"><Input required maxLength={200} value={form.provider} onChange={(e) => set({ provider: e.target.value })} /></Row>
          <Row label="Title" wide><Input required maxLength={200} value={form.title} onChange={(e) => set({ title: e.target.value })} /></Row>
          <Row label="Official link" wide><Input required type="url" placeholder="https://" value={form.url} onChange={(e) => set({ url: e.target.value })} /></Row>
          <Row label="What it is, in one to three sentences" wide><Textarea required rows={3} maxLength={1200} value={form.summary} onChange={(e) => set({ summary: e.target.value })} /></Row>
          <Row label="How it helps an application (optional)" wide><Textarea rows={2} maxLength={500} value={form.helps ?? ""} onChange={(e) => set({ helps: e.target.value })} /></Row>
          <Row label="Full details (optional). Start a heading with ## and a bullet with a dash" wide><Textarea rows={10} maxLength={12000} placeholder={"## What you get\n- A monthly allowance\n- Return flights"} value={form.details ?? ""} onChange={(e) => set({ details: e.target.value })} /></Row>
        </div>
        <Picks label="Who it suits. Leave empty for everyone." options={PROFILE_STAGES} value={form.stages} onChange={(stages) => set({ stages })} />
        <Picks label="Departments. Leave empty for any." options={PROFILE_FIELDS} value={form.fields} onChange={(fields) => set({ fields })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Row label="Online or in person">
            <Select value={form.format} onChange={(e) => set({ format: e.target.value })}>
              {PROFILE_FORMATS.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </Select>
          </Row>
          <Row label="Place (if in person)"><Input maxLength={120} value={form.location ?? ""} onChange={(e) => set({ location: e.target.value })} /></Row>
          <Row label="Cost or pay"><Input maxLength={160} value={form.cost ?? ""} onChange={(e) => set({ cost: e.target.value })} /></Row>
          <Row label="How long it takes"><Input maxLength={120} value={form.duration ?? ""} onChange={(e) => set({ duration: e.target.value })} /></Row>
          <Row label="Who can apply"><Input maxLength={500} value={form.who ?? ""} onChange={(e) => set({ who: e.target.value })} /></Row>
          <Row label="Deadline (it is hidden after this day)"><Input type="date" value={form.deadline?.slice(0, 10) ?? ""} onChange={(e) => set({ deadline: e.target.value || null })} /></Row>
        </div>
        <div className="flex flex-wrap gap-6">
          <Checkbox label="Free, or pays the student" checked={form.free} onChange={(free) => set({ free })} />
          <Checkbox label="Show on the site" checked={form.published} onChange={(published) => set({ published })} />
        </div>
        <div className="flex gap-2.5">
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Post opportunity"}</Button>
          <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
        </div>
      </form>
    );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Volunteering, internships, fellowships, startup grants, training, certificates and competitions for the Build your profile page.</p>
        <Button onClick={() => { setEditing(null); setForm(BLANK); }}>
          <Plus className="size-4" /> Post an opportunity
        </Button>
      </div>
      <ul className="mt-5 divide-y divide-border rounded-xl border border-border bg-card">
        {list.data?.map((item) => (
          <li key={item.id} className="flex items-center gap-4 px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{item.title}</p>
              <p className="truncate text-[13px] text-muted-foreground">
                {PROFILE_KINDS.find((k) => k.id === item.kind)?.one} · {item.provider}
                {!item.published && " · Hidden"}
              </p>
            </div>
            <Button size="sm" variant="outline" aria-label={`Edit ${item.title}`} onClick={() => { setEditing(item.id); setForm(item); }}><Pencil className="size-4" /></Button>
            <Button size="sm" variant="outline" aria-label={`Delete ${item.title}`} onClick={() => setRemove(item)}><Trash2 className="size-4" /></Button>
          </li>
        ))}
        {list.data?.length === 0 && <li className="px-5 py-12 text-center text-sm text-muted-foreground">You have not posted anything yet.</li>}
      </ul>
      <ConfirmDialog
        open={Boolean(remove)}
        confirmLabel="Delete"
        onCancel={() => setRemove(null)}
        title="Delete this opportunity?"
        description={remove ? `"${remove.title}" will be removed from the site.` : ""}
        onConfirm={async () => {
          if (!remove) return;
          await api(`/profile-opportunities/${remove.id}`, { method: "DELETE" }).catch((err: Error) => toast.error(err.message));
          setRemove(null);
          await refresh();
        }}
      />
    </div>
  );
}

function Row({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={cn("block", wide && "sm:col-span-2")}>
      <Label className="mb-1.5 text-[13px] text-muted-foreground">{label}</Label>
      {children}
    </label>
  );
}

function Picks({ label, options, value, onChange }: { label: string; options: readonly { id: string; label: string }[]; value: string[]; onChange: (next: string[]) => void }) {
  return (
    <fieldset>
      <legend className="text-[13px] text-muted-foreground">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.id);
          return (
            <button key={o.id} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== o.id) : [...value, o.id])} className={cn("h-9 cursor-pointer rounded-lg border px-3 text-[13px] font-medium transition-colors", on ? "border-primary bg-primary-soft text-primary" : "border-input hover:bg-muted")}>
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
