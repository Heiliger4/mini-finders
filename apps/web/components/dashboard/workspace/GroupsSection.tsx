"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Copy, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { RIASEC, STYLES, TEAM_MINIMUM, type Answers, type GroupSummary } from "@finders/shared";
import { Row } from "@/components/counsellors/CounsellorFields";
import { Radar } from "@/components/guidance/test/Radar";
import { TestReport } from "@/components/guidance/test/TestReport";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";

type Org = { id: string; kind: string; name: string; city: string | null; website: string | null; about: string; logo_url: string | null; color: string | null; status: string; groups: { id: string; name: string; code: string; open: boolean; _count: { results: number } }[] };
type Person = { id: string; name: string; at: string; code: string[]; fields: string[]; stream: string; flat: boolean; answers: Answers };
type Group = { id: string; name: string; code: string; open: boolean; kind: string; count: number; summary: GroupSummary | null; people: Person[] };
const NOUN: Record<string, [string, string, string]> = { school: ["class", "Grade 11 A", "students"], company: ["team", "Customer service", "people"], brand: ["group", "Saturday group", "people"] };
const fail = (err: unknown) => toast.error(err instanceof Error ? err.message : "Could not save");

/** Classes, teams and groups that take the career test. */
export function GroupsSection() {
  const q = useQuery({ queryKey: ["test-orgs"], queryFn: () => api<Org[]>("/test-orgs") });
  const [open, setOpen] = useState<string | null>(null);
  if (q.isLoading) return <Skeleton className="h-72 w-full rounded-xl" />;
  if (open) return <OneGroup id={open} onBack={() => { setOpen(null); void q.refetch(); }} />;
  if (!q.data?.length)
    return <div className="dash-panel max-w-2xl p-7 md:p-9"><h2 className="text-xl font-semibold">Give the test to a group</h2><p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">For a class, a team, or people who come to you.</p><div className="mt-6 flex flex-wrap gap-3"><ButtonLink href="/for-schools">For schools</ButtonLink><ButtonLink href="/for-companies" variant="outline">For companies</ButtonLink><ButtonLink href="/your-own-test" variant="outline">Under your name</ButtonLink></div></div>;
  return <div className="space-y-8">{q.data.map((o) => <OneOrg key={o.id} org={o} onOpen={setOpen} onChange={() => void q.refetch()} />)}</div>;
}

const link = (code: string) => `${window.location.origin}/t/${code}`;
const copy = (code: string) => void navigator.clipboard.writeText(link(code)).then(() => toast.success("Link copied"));

function OneOrg({ org: o, onOpen, onChange }: { org: Org; onOpen: (id: string) => void; onChange: () => void }) {
  const [noun, hint, many] = NOUN[o.kind] ?? NOUN.brand;
  const [name, setName] = useState("");
  const [look, setLook] = useState({ logo_url: o.logo_url, color: o.color ?? "#1949c8" });
  const [busy, setBusy] = useState(false);
  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    await api(`/test-orgs/${o.id}/groups`, { method: "POST", body: JSON.stringify({ name }) }).then(() => { setName(""); onChange(); }, fail);
    setBusy(false);
  }
  async function saveLook(next: typeof look) {
    setLook(next);
    await api(`/test-orgs/${o.id}`, { method: "PATCH", body: JSON.stringify({ ...o, ...next }) }).then(() => toast.success("Saved"), fail);
    onChange();
  }
  async function upload(file?: File) {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    setBusy(true);
    await api<{ url: string }>(`/test-orgs/${o.id}/logo`, { method: "POST", body }).then((r) => saveLook({ ...look, logo_url: r.url }), fail);
    setBusy(false);
  }
  return (
    <section className="dash-panel overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-5 border-b border-border p-5 md:p-7">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- a logo from any address */}
          {look.logo_url && <img src={look.logo_url} alt="" className="h-12 max-w-32 object-contain" />}
          <div><h2 className="text-xl font-semibold">{o.name}</h2><p className="text-sm text-muted-foreground">{o.status === "approved" ? `${o.groups.length} ${o.groups.length === 1 ? noun : noun === "class" ? "classes" : `${noun}s`}` : o.status === "pending" ? "We are reading your request" : "Not approved. Write to us if you think this is a mistake."}</p></div>
        </div>
        {o.status === "approved" && (
          <div className="flex items-center gap-2.5">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-input px-4 text-sm font-semibold hover:bg-muted"><Upload className="size-4" /> {look.logo_url ? "Change logo" : "Add logo"}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(e) => void upload(e.target.files?.[0])} /></label>
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 text-sm font-semibold"><input type="color" value={look.color} onChange={(e) => setLook({ ...look, color: e.target.value })} onBlur={() => look.color !== (o.color ?? "#1949c8") && void saveLook(look)} className="size-6 cursor-pointer border-0 bg-transparent p-0" /> Colour</label>
          </div>
        )}
      </header>
      {o.status === "approved" && (
        <>
          <ul className="divide-y divide-border">
            {o.groups.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 md:px-7">
                <div className="min-w-40 flex-1"><p className="font-semibold">{g.name}</p><p className="text-[13px] text-muted-foreground">{g._count.results} {many}{g.open ? "" : " · closed"}</p></div>
                <span className="font-mono text-xl font-semibold tracking-[0.12em]">{g.code}</span>
                <Button size="sm" variant="outline" onClick={() => copy(g.code)}><Copy className="size-4" /> Copy link</Button>
                <Button size="sm" onClick={() => onOpen(g.id)}>Open</Button>
              </li>
            ))}
          </ul>
          <form onSubmit={add} className="flex flex-wrap items-end gap-3 border-t border-border bg-canvas p-5 md:px-7"><div className="min-w-56 flex-1 sm:max-w-sm"><Row label={`New ${noun}`}><Input required maxLength={80} placeholder={hint} value={name} onChange={(e) => setName(e.target.value)} /></Row></div><Button type="submit" disabled={busy}><Plus className="size-4" /> Make a code</Button></form>
        </>
      )}
    </section>
  );
}

function OneGroup({ id, onBack }: { id: string; onBack: () => void }) {
  const q = useQuery({ queryKey: ["test-group-results", id], queryFn: () => api<Group>(`/test-orgs/groups/${id}`) });
  const [who, setWho] = useState<Person | null>(null);
  const g = q.data;
  if (who) return <div className="-mx-4 overflow-hidden rounded-xl border border-border bg-background sm:mx-0"><button type="button" onClick={() => setWho(null)} className="flex cursor-pointer items-center gap-2 px-6 py-4 text-sm font-semibold text-primary print:hidden"><ArrowLeft className="size-4" /> Back to {g?.name}</button><TestReport answers={who.answers} savedToAccount onAgain={() => setWho(null)} shared={{ name: who.name, again: "Back to the group", note: "Shared with you only. Read it together with them." }} /></div>;
  if (!g) return q.isLoading ? <Skeleton className="h-72 w-full rounded-xl" /> : <p className="dash-panel p-8 text-sm">We couldn&apos;t load this group. <button type="button" onClick={onBack} className="cursor-pointer font-medium text-primary underline">Go back</button></p>;
  const s = g.summary;
  const act = (path: string, init: RequestInit, then: () => void) => api(path, init).then(then, fail);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div><button type="button" onClick={onBack} className="mb-3 flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All groups</button><h2 className="font-serif text-4xl font-medium tracking-[-0.02em]">{g.name}</h2><p className="mt-2 text-[15px] text-muted-foreground">{g.count} answered. Code <strong className="font-mono tracking-wider text-foreground">{g.code}</strong></p></div>
        <div className="flex flex-wrap gap-2.5"><Button size="sm" variant="outline" onClick={() => copy(g.code)}><Copy className="size-4" /> Copy link</Button><Button size="sm" variant="outline" onClick={() => void act(`/test-orgs/groups/${id}`, { method: "PATCH", body: JSON.stringify({ open: !g.open }) }, () => void q.refetch())}>{g.open ? "Close to new answers" : "Open again"}</Button><Button size="sm" variant="ghost" onClick={() => window.confirm(`Delete ${g.name} and all its answers? This cannot be undone.`) && void act(`/test-orgs/groups/${id}`, { method: "DELETE" }, onBack)}><Trash2 className="size-4" /> Delete</Button></div>
      </div>
      {!s ? (
        <p className="dash-panel px-6 py-12 text-center text-[16px] leading-relaxed text-muted-foreground">The team&apos;s page opens after {TEAM_MINIMUM} people have answered, so nobody can be picked out. {TEAM_MINIMUM - g.count} more to go.</p>
      ) : !s.people ? (
        <p className="dash-panel px-6 py-12 text-center text-[16px] text-muted-foreground">Nobody has answered yet. Write the code on the board, or send the link.</p>
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <section className="dash-panel p-6"><h3 className="text-lg font-semibold">What the group enjoys</h3><p className="mt-1 text-sm text-muted-foreground">Averages. 50 is the middle of everyone who took the test.</p><Radar values={s.interests} className="mx-auto mt-2 w-full max-w-sm" /></section>
            {g.kind === "company" ? (
              <section className="dash-panel p-6"><h3 className="text-lg font-semibold">How people like to work</h3><ul className="mt-5 space-y-6">{s.styles.map((x) => { const d = STYLES.find((y) => y.id === x.id)!; return <li key={x.id}><p className="font-semibold">{d.name}</p><div className="mt-2 flex h-9 overflow-hidden rounded-lg text-sm font-semibold text-white">{([["low", x.low, "#8a97ad"], ["mid", x.mid, "#4d74d8"], ["high", x.high, "#1949c8"]] as const).filter(([, n]) => n > 0).map(([k, n, c]) => <span key={k} className="grid place-items-center" style={{ width: `${(n / s.people) * 100}%`, background: c }}>{n}</span>)}</div><p className="mt-1.5 flex justify-between gap-6 text-[13px] text-muted-foreground"><span>Less</span><span>More</span></p></li>; })}</ul></section>
            ) : (
              <section className="dash-panel p-6"><h3 className="text-lg font-semibold">Fields that come up most</h3><p className="mt-1 text-sm text-muted-foreground">In how many people&apos;s first three.</p><ul className="mt-4 space-y-2.5">{s.fields.map((f) => <li key={f.id} className="grid grid-cols-[minmax(0,13rem)_minmax(0,1fr)_2rem] items-center gap-3 text-sm"><span>{f.label}</span><span className="h-5 rounded bg-border/50"><span className="block h-full rounded bg-primary" style={{ width: `${(f.people / s.people) * 100}%` }} /></span><span className="text-right font-semibold tabular-nums">{f.people}</span></li>)}</ul>{g.kind === "school" && <p className="mt-5 border-t border-border pt-4 text-[15px]">Interests lean to: natural stream <strong>{s.streams.natural}</strong>, social stream <strong>{s.streams.social}</strong>, either <strong>{s.streams.either}</strong>.</p>}</section>
            )}
          </div>
          <section className="dash-panel p-6"><h3 className="text-lg font-semibold">What matters to them</h3><ul className="mt-4 grid gap-x-10 gap-y-2.5 sm:grid-cols-2">{s.motives.map((m) => <li key={m.id} className="flex justify-between gap-4 border-b border-border pb-2.5 text-[15px]"><span>{m.label}</span><strong className="tabular-nums">{m.people}</strong></li>)}</ul></section>
          {g.kind === "company" && <section className="dash-panel p-6"><h3 className="text-lg font-semibold">Talk about it together</h3><ul className="mt-4 space-y-3 text-[16px] leading-relaxed">{["Which of our weekly tasks would nobody choose? Can we share or change them?", `Our lowest interest is ${RIASEC[s.interests.indexOf(Math.min(...s.interests))].name.toLowerCase()}. Where does that show, and who could help?`, "When do planners and improvisers here get in each other's way? What would make it easier?", `Many chose \u201c${s.motives[0].label.toLowerCase()}\u201d. What could we change this quarter?`].map((t) => <li key={t} className="border-l-2 border-primary pl-4">{t}</li>)}</ul></section>}
          {g.people.length > 0 && (
            <section className="dash-panel overflow-x-auto"><table className="w-full min-w-[42rem] text-left text-[15px]"><thead className="text-[13px] text-muted-foreground"><tr>{["Name", "Mostly", "First three fields", ""].map((h, i) => <th key={i} className="px-6 py-3 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-border border-t border-border">{g.people.map((x) => <tr key={x.id}><td className="whitespace-nowrap px-6 py-3.5 font-semibold">{x.name}</td><td className="whitespace-nowrap px-6 py-3.5">{x.flat ? "All alike, ask again" : x.code.slice(0, 2).map((c) => RIASEC.find((t) => t.id === c)!.name).join(", ")}</td><td className="px-6 py-3.5 text-muted-foreground">{x.fields.join(", ")}</td><td className="whitespace-nowrap px-6 py-2 text-right"><Button size="sm" variant="outline" onClick={() => { setWho(x); window.scrollTo({ top: 0 }); }}>Report</Button><Button size="icon" variant="ghost" className="ml-1.5" aria-label={`Delete ${x.name}`} onClick={() => window.confirm(`Delete ${x.name}'s answers?`) && void act(`/test-orgs/groups/${id}/results/${x.id}`, { method: "DELETE" }, () => void q.refetch())}><Trash2 className="size-4" /></Button></td></tr>)}</tbody></table></section>
          )}
        </>
      )}
    </div>
  );
}
