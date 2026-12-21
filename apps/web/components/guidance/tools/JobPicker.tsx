"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Banknote, Briefcase, Building2, Code, Cog, Compass, FlaskConical, GraduationCap, HandHeart, HeartPulse, Palette, Plane, Scale, Search, ShieldAlert, Sprout, Truck, Users, Wrench, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { JobIndex } from "@/lib/skill-maps/all-jobs";
import type { FieldId, Job } from "@/lib/skill-maps/jobs";

export const FIELD_ICONS: Record<FieldId, typeof Code> = { technology: Code, business: Briefcase, finance: Banknote, engineering: Cog, health: HeartPulse, law: Scale, marketing: Palette, education: GraduationCap, science: FlaskConical, building: Building2, people: Users, nature: Sprout, transport: Truck, hospitality: Compass, safety: ShieldAlert, community: HandHeart, trades: Wrench };
/** A few families have a better picture than their field. */
export const FAMILY_ICONS: Record<string, typeof Code> = { driving: Plane };
const count = (f: JobIndex[number]) => f.families.reduce((n, x) => n + x.jobs.length, 0);
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Find a job by field, or by any of its names. */
export function JobPicker({ fields, fits, start, onPick }: { fields: JobIndex; /** From the career test. */ fits: Job[]; start: FieldId | null; onPick: (id: string) => void }) {
  const [field, setField] = useState<FieldId | null>(start);
  const [q, setQ] = useState("");
  const words = plain(q);
  const chosen = fields.find((f) => f.id === field);
  const go = (id: FieldId | null) => { setField(id); setQ(""); window.scrollTo({ top: 0 }); };
  const found = words
    ? fields.flatMap((f) => f.families.flatMap((x) => x.jobs.map((job) => {
        const names = [job.name, ...job.also];
        const hit = names.find((n) => plain(n).startsWith(words)) ?? names.find((n) => ` ${plain(n)}`.includes(` ${words}`)) ?? names.find((n) => plain(n).includes(words));
        const rank = !hit ? 9 : plain(hit) === words ? 0 : plain(hit).startsWith(words) ? 1 : 2;
        return { f, job, hit, rank: hit ? rank + (hit === job.name ? 0 : 0.5) : plain(`${job.line} ${x.name}`).includes(words) ? 5 : 9 };
      }))).filter((x) => x.rank < 9).sort((a, b) => a.rank - b.rank)
    : [];
  return (
    <div className="page-shell grid gap-x-12 gap-y-8 py-10 md:py-14 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <nav aria-label="Fields" className="hidden lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)] lg:block lg:max-h-[calc(100dvh-var(--nav-h)-3rem)] lg:self-start lg:overflow-y-auto">
        <ul className="space-y-0.5">
          <li><FieldLink on={!field && !words} onClick={() => go(null)} label="All fields" n={fields.reduce((n, f) => n + count(f), 0)} /></li>
          {fields.map((f) => <li key={f.id}><FieldLink on={field === f.id && !words} onClick={() => go(f.id)} label={f.name} n={count(f)} color={f.color} /></li>)}
        </ul>
      </nav>
      <div className="min-w-0">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input aria-label="Search jobs" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any job: pilot, DevOps, midwife" className="h-14 w-full rounded-2xl border border-input bg-card pl-14 pr-14 text-[17px] outline-none focus:border-primary focus:ring-3 focus:ring-primary/15" />
          {q && <button type="button" aria-label="Clear" onClick={() => setQ("")} className="absolute right-2 top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X className="size-5" /></button>}
        </div>
        {fits.length > 0 && !field && !words && (
          <p className="mt-5 flex flex-wrap items-center gap-2 text-[15px] text-muted-foreground">From your test: {fits.map((j) => <button key={j.id} type="button" onClick={() => onPick(j.id)} className="cursor-pointer rounded-lg bg-primary-soft px-3 py-1.5 font-semibold text-primary hover:bg-primary-muted">{j.name}</button>)}</p>
        )}

        {words ? (
          <section className="mt-8">
            <p role="status" className="text-[15px] text-muted-foreground"><strong className="text-foreground">{found.length}</strong> {found.length === 1 ? "job" : "jobs"}</p>
            {found.length ? <ul className="mt-4 grid gap-4 md:grid-cols-2">{found.slice(0, 40).map(({ f, job, hit }) => <li key={job.id}><JobCard job={job} color={f.color} under={hit && hit !== job.name ? `Also called ${hit}` : f.name} onPick={onPick} /></li>)}</ul> : <p className="mt-6 text-lg">No job has that name here yet. Try a shorter word, or look through the fields.</p>}
          </section>
        ) : chosen ? (
          <div className="mt-8">
            <button type="button" onClick={() => go(null)} className="mb-4 flex cursor-pointer items-center gap-1.5 text-[15px] font-medium text-primary lg:hidden"><ArrowLeft className="size-4" /> All fields</button>
            <h2 className="font-serif text-4xl font-medium tracking-[-0.02em]">{chosen.name}</h2>
            {chosen.families.map((x) => (
              <section key={x.id} className="mt-9">
                <h3 className="text-xl font-semibold">{x.name}</h3>
                <ul className="mt-4 grid gap-4 md:grid-cols-2">{x.jobs.map((job) => <li key={job.id}><JobCard job={job} color={chosen.color} onPick={onPick} /></li>)}</ul>
              </section>
            ))}
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {fields.map((f) => {
              const Icon = FIELD_ICONS[f.id];
              return (
                <li key={f.id} className="last:sm:col-span-2">
                  <button type="button" onClick={() => go(f.id)} style={{ background: f.color }} className="group relative flex h-full min-h-52 w-full cursor-pointer flex-col overflow-hidden rounded-3xl p-6 text-left text-white transition-transform duration-200 hover:-translate-y-1 hover:shadow-xl motion-reduce:transform-none">
                    <Icon aria-hidden className="absolute -bottom-6 -right-6 size-36 text-white/12 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 motion-reduce:transform-none" strokeWidth={1.5} />
                    <span className="font-serif text-[1.65rem] font-medium leading-[1.1] tracking-[-0.015em]">{f.name}</span>
                    <span className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-white/85">{f.families.map((x) => x.name).join(", ")}</span>
                    <span className="mt-auto flex items-center gap-2 pt-5 text-[15px] font-semibold">{count(f)} jobs <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function FieldLink({ on, onClick, label, n, color }: { on: boolean; onClick: () => void; label: string; n: number; color?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-1.5 text-left text-[15px] leading-tight", on ? "bg-primary-soft font-semibold text-primary" : "hover:bg-muted")}>
      <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: color ?? "hsl(var(--foreground))" }} />
      <span className="flex-1">{label}</span>
      <span className="text-sm font-normal tabular-nums text-muted-foreground">{n}</span>
    </button>
  );
}

function JobCard({ job, color, under, onPick }: { job: Job; color: string; under?: string; onPick: (id: string) => void }) {
  return (
    <button type="button" onClick={() => onPick(job.id)} className="group relative flex h-full w-full cursor-pointer items-start gap-4 overflow-hidden rounded-2xl border border-border bg-card py-5 pl-7 pr-5 text-left transition-[border-color,box-shadow] hover:border-primary hover:shadow-lg">
      <span aria-hidden className="absolute inset-y-0 left-0 w-2" style={{ background: color }} />
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold leading-snug group-hover:text-primary">{job.name}</span>
        <span className="mt-1 block text-[15px] leading-relaxed text-muted-foreground">{job.line}</span>
        {under && <span className="mt-2 block text-sm font-medium">{under}</span>}
      </span>
      <ArrowRight className="mt-1 size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
    </button>
  );
}
