"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ADMISSION_LEVELS, PROFILE_FIELDS } from "@finders/shared";
import { Row } from "@/components/counsellors/CounsellorFields";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useSearchParams } from "@/lib/navigation";
import type { University } from "@/lib/universities";

export function AskHelp() {
  const { me, loading } = useAuth();
  const listed = (useSearchParams().get("u") ?? "").split("|").filter(Boolean).slice(0, 8);
  const mine = useQuery({ queryKey: ["admissions"], queryFn: () => api<{ status: string; role: string }[]>("/admissions"), enabled: Boolean(me) });
  const year = new Date().getFullYear();
  const starts = [`September ${year + 1}`, `January ${year + 2}`, `September ${year + 2}`, "Later"];
  const [f, setF] = useState({ level: "bachelor", field: "computing", intake: starts[0], budget: "", about: "", list: listed.join("\n") });
  const [busy, setBusy] = useState(false);
  if (loading || (me && mine.isLoading)) return <div className="h-64" />;
  if (!me) {
    const next = encodeURIComponent(`/admission-help${listed.length ? `?u=${encodeURIComponent(listed.join("|"))}` : ""}`);
    return (
      <div className="max-w-2xl rounded-2xl border border-border bg-card p-7 md:p-9">
        <h3 className="text-xl font-semibold">Sign in first</h3>
        <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">You and your counsellor follow the applications in your dashboard, so you need a free account.</p>
        <div className="mt-6 flex flex-wrap gap-3"><ButtonLink href={`/auth?mode=signup&next=${next}`}>Create account</ButtonLink><ButtonLink href={`/auth?next=${next}`} variant="outline">Sign in</ButtonLink></div>
      </div>
    );
  }
  if (mine.data?.some((c) => c.role === "student" && ["new", "active"].includes(c.status)))
    return (
      <div className="max-w-2xl rounded-2xl border border-border bg-card p-7 md:p-9">
        <h3 className="text-xl font-semibold">We have your request</h3>
        <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">Change your list and see who helps you in the dashboard.</p>
        <ButtonLink href="/dashboard?tab=admission" className="mt-6">Open it</ButtonLink>
      </div>
    );
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const names = f.list.split("\n").map((n) => n.trim()).filter(Boolean).slice(0, 8);
      // Names from our shortlist also get the university's website.
      const known = names.length ? await fetch("/data/us-universities.json").then((r) => r.json() as Promise<University[]>).catch(() => []) : [];
      await api("/admissions", { method: "POST", body: JSON.stringify({ ...f, universities: names.map((name) => ({ name, url: known.find((u) => u.n === name)?.u })) }) });
      toast.success("Sent. You can follow it in your dashboard.");
      await mine.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send");
    }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="max-w-4xl rounded-2xl border border-border bg-card p-6 md:p-9">
      <div className="grid gap-5 sm:grid-cols-2">
        <Row label="I want to study for a"><Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}>{ADMISSION_LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</Select></Row>
        <Row label="In"><Select value={f.field} onChange={(e) => setF({ ...f, field: e.target.value })}>{PROFILE_FIELDS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</Select></Row>
        <Row label="Starting"><Select value={f.intake} onChange={(e) => setF({ ...f, intake: e.target.value })}>{starts.map((s) => <option key={s} value={s}>{s}</option>)}</Select></Row>
        <Row label="What your family can pay a year (optional)"><Input maxLength={120} placeholder="Nothing, I need full funding" value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} /></Row>
        <Row label="Your grades, tests and anything we should know" wide><Textarea required maxLength={2000} rows={5} placeholder="Grade 12 average 88. No IELTS yet. I would like to live near my aunt in Toronto." value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Row>
        <Row label="Universities you like, one on each line (optional)" wide><Textarea rows={4} value={f.list} onChange={(e) => setF({ ...f, list: e.target.value })} /></Row>
      </div>
      <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Our admins and the counsellor we choose will read this. Do not write passport or bank numbers.</p>
      <Button type="submit" size="lg" className="mt-5" disabled={busy}>{busy ? "Sending\u2026" : "Ask for help"}</Button>
    </form>
  );
}
