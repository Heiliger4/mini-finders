"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, Eye, ShieldCheck } from "lucide-react";
import { readAnswers } from "@finders/shared";
import { EMPTY, Questions, type Progress } from "@/components/guidance/test/CareerTest";
import { TestReport } from "@/components/guidance/test/TestReport";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { useKept } from "@/lib/use-kept";

type Group = { name: string; org: { name: string; kind: string; logo_url: string | null; color: string | null; website: string | null } };
type Kept = Progress & { name: string; agreed: boolean; sent: boolean };
const NEW: Kept = { ...EMPTY, name: "", agreed: false, sent: false };

/** The career test inside a class or a team, under the school's or company's own name. */
export function GroupTest({ code }: { code: string }) {
  const id = code.toUpperCase();
  const group = useQuery({ queryKey: ["test-group", id], queryFn: () => api<Group>(`/test-groups/${encodeURIComponent(id)}`), retry: false });
  const [p, setP, ready] = useKept<Kept>(`group-${id}`, NEW);
  const [going, setGoing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (group.isLoading || !ready) return <div className="min-h-[70dvh]" />;
  if (!group.data)
    return (
      <div className="page-shell grid min-h-[70dvh] place-items-center py-20 text-center">
        <div className="max-w-md">
          <h1 className="heading-page">{group.error instanceof ApiError && group.error.status === 404 ? "This code does not work" : "We couldn't open the test"}</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-muted-foreground">{group.error instanceof ApiError && group.error.status === 404 ? "It may be closed, or one letter may be wrong. Ask the person who gave it to you." : "Check your connection and try again."}</p>
          <Button size="lg" className="mt-7" onClick={() => void group.refetch()}>Try again</Button>
        </div>
      </div>
    );
  const { org } = group.data;
  const company = org.kind === "company";
  const answers = p.done ? readAnswers(p) : null;

  async function send(next: Kept) {
    setBusy(true);
    setError("");
    try {
      await api(`/test-groups/${encodeURIComponent(id)}/results`, { method: "POST", body: JSON.stringify({ name: next.name, agreed: next.agreed, answers: { interests: next.interests, style: next.style, motives: next.motives } }) });
      setP({ ...next, sent: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send");
    }
    setBusy(false);
  }
  const finish = (motives: string[]) => {
    const next = { ...p, motives, done: true };
    setP(next);
    setGoing(false);
    window.scrollTo({ top: 0 });
    void send(next);
  };

  const brand = (
    <div className="border-b border-border bg-background" style={org.color ? { borderTop: `5px solid ${org.color}` } : undefined}>
      <div className="page-shell flex items-center gap-4 py-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- a logo from any address */}
        {org.logo_url ? <img src={org.logo_url} alt="" className="h-12 max-w-40 object-contain" /> : <span className="grid size-12 place-items-center rounded-xl bg-primary-soft text-primary"><Building2 className="size-6" /></span>}
        <div><p className="text-lg font-semibold leading-tight">{org.name}</p><p className="text-sm text-muted-foreground">{group.data.name}</p></div>
      </div>
    </div>
  );

  if (going) return <Questions progress={p} onChange={(x) => setP({ ...p, ...x })} onFinish={finish} onLeave={() => setGoing(false)} />;
  if (answers)
    return (
      <>
        {brand}
        {!p.sent && <div className="page-shell pt-6"><div role="alert" className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-amber/10 px-5 py-4 text-[15px] text-amber"><span>{busy ? "Sending your answers\u2026" : error || "Your answers are not sent yet."}</span>{!busy && <Button size="sm" onClick={() => void send(p)}>Send again</Button>}</div></div>}
        <TestReport
          answers={answers}
          savedToAccount={false}
          onAgain={() => { if (p.sent || window.confirm("These answers are not sent yet. Clear them?")) { setP(NEW); window.scrollTo({ top: 0 }); } }}
          shared={{ brand: { name: org.name, color: org.color }, name: company ? null : p.name, again: company ? "Clear my answers" : "Next person", note: company ? `${org.name} sees the team together, never your own answers. This report is only here, so save it.` : `${org.name} can see this report. Save your own copy.` }}
        />
      </>
    );
  return (
    <>
      {brand}
      <div className="relative overflow-hidden bg-canvas">
        <div aria-hidden className="guide-grid absolute inset-0" />
        <form className="page-shell relative grid gap-12 py-14 md:py-20 lg:grid-cols-2 lg:items-center" onSubmit={(e) => { e.preventDefault(); setGoing(true); }}>
          <div>
            <h1 className="text-balance font-serif text-[clamp(2.5rem,6vw,4.25rem)] font-medium leading-[1.02] tracking-[-0.025em]">{company ? "See how your team works" : "Find the work that fits you"}</h1>
            <p className="lede mt-5 max-w-lg">64 short questions, then three things that matter to you. About six minutes. There are no right answers.</p>
          </div>
          <div className="rounded-2xl border border-border bg-background p-6 shadow-xl md:p-9">
            {!company && <label className="block"><span className="text-[17px] font-semibold">Your full name</span><Input required maxLength={80} autoComplete="off" className="mt-2 h-12 text-lg" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></label>}
            <p className={company ? "flex gap-3 text-[16px] leading-relaxed" : "mt-6 flex gap-3 text-[16px] leading-relaxed"}>
              {company ? <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald" /> : <Eye className="mt-0.5 size-5 shrink-0 text-primary" />}
              {company ? `${org.name} sees only the averages of the whole team, and only after five people have answered. We do not ask for your name. It is for working better together, not for judging anyone.` : `${org.name} will see your name and your report, to help you choose. Nobody else will.`}
            </p>
            <label className="mt-5 flex cursor-pointer items-start gap-3 text-[16px] leading-relaxed"><input type="checkbox" required checked={p.agreed} onChange={(e) => setP({ ...p, agreed: e.target.checked })} className="mt-1 size-5 shrink-0 accent-[hsl(var(--primary))]" /> {company ? "I agree to add my answers to the team." : "I agree to share my report with them."}</label>
            <Button type="submit" size="lg" className="mt-7 h-14 w-full text-base">{p.interests.length ? "Carry on" : "Start the test"}</Button>
            <p className="mt-4 text-center text-sm text-muted-foreground">Test by Finders. Rather do it in private? <a href="/guidance/test" className="font-medium text-primary underline-offset-4 hover:underline">Take it on your own</a>.</p>
          </div>
        </form>
      </div>
    </>
  );
}
