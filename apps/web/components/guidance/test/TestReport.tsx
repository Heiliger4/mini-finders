"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, ArrowUpRight, RotateCcw } from "lucide-react";
import { FIELD_PROFILES, MOTIVES, RIASEC, scoreTest, STYLES, type Answers } from "@finders/shared";
import { NextSteps } from "@/components/guidance/kit";
import { Radar } from "@/components/guidance/test/Radar";
import { PdfButton } from "@/components/pdf/PdfButton";
import { useAuth } from "@/components/providers/auth-provider";
import { Button, buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { fieldGuide, inSentence } from "@/lib/fields";

const type = (id: string) => RIASEC.find((t) => t.id === id)!;
const listed = (words: string[]) => new Intl.ListFormat("en", { type: "conjunction" }).format(words);

export function TestReport({ answers, onAgain, savedToAccount, shared }: { answers: Answers; onAgain: () => void; savedToAccount: boolean; /** Taken in a class or team, or opened by its owner: whose report it is, and who can see it. */ shared?: { name: string | null; note: string; again: string; brand?: { name: string; color: string | null } } }) {
  const { me } = useAuth();
  const r = useMemo(() => scoreTest(answers), [answers]);
  const [first, second, third] = r.code.map(type);
  const top = r.fields.slice(0, 3);
  const highSchool = r.stream === "natural" ? "the natural stream" : r.stream === "social" ? "the social stream" : "either stream";

  return (
    <div data-report>
      <header className="relative overflow-hidden border-b border-border bg-canvas">
        <div aria-hidden className="guide-grid absolute inset-0" />
        <div className="page-shell relative grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <p className="text-[17px] text-muted-foreground">{shared ? (shared.name ? `${shared.name}, you are mostly` : "You are mostly") : me?.profile?.given_name || me?.profile?.full_name?.split(" ")[0] ? `${me.profile.given_name || me.profile.full_name!.split(" ")[0]}, you are mostly` : "You are mostly"}</p>
            <h1 className="mt-2 font-serif text-[clamp(2.75rem,6vw,4.75rem)] font-medium leading-[1] tracking-[-0.03em]">
              <span style={{ color: first.color }} className="report-word">{first.name.toLowerCase()}</span>,<br />
              <span style={{ color: second.color }} className="report-word">{second.name.toLowerCase()}</span> and<br />
              <span style={{ color: third.color }} className="report-word">{third.name.toLowerCase()}</span>
            </h1>
            <p className="lede mt-6 max-w-lg">{first.does} {second.does}</p>
            <div className="mt-8 flex flex-wrap gap-3 print:hidden">
              <PdfButton make={async () => (await import("@/components/pdf/report")).reportPdf({ answers, name: shared ? shared.name : me?.profile?.full_name ?? null, brand: shared?.brand })} />
              <Button size="lg" variant="outline" onClick={onAgain}><RotateCcw className="size-4" /> {shared?.again ?? "Take it again"}</Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground print:hidden">
              {shared ? shared.note : savedToAccount ? "Saved to your account. Only you can see it." : <>Kept in this browser only. <Link href="/auth?mode=signup" className="font-medium text-primary underline-offset-4 hover:underline">Create an account</Link> to keep it.</>}
            </p>
          </div>
          <div className="mx-auto w-full max-w-md">
            <Radar values={r.interests.map((i) => i.percentile)} className="w-full" />
            <p className="text-center text-sm text-muted-foreground">50 is the middle of everyone who took it. 80 means you enjoy it more than 80 in 100 people.</p>
          </div>
        </div>
      </header>

      {r.flat && (
        <p className="page-shell pt-10">
          <span className="block rounded-xl bg-amber/10 px-5 py-4 text-[15px] leading-relaxed text-amber">You answered most tasks in a similar way, so the order below says less than usual. Try again on another day, and use the ends of the scale when you feel strongly.</span>
        </p>
      )}

      <section className="page-shell py-16 md:py-20">
        <h2 className="heading-section">Three fields to look at first</h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">Your interests look most like those of people who studied these. If you are in high school, {r.stream === "either" ? "they fit either stream" : `most of them start in ${highSchool}`}.</p>
        <ol className="mt-10 space-y-5">
          {top.map((f, i) => {
            const g = fieldGuide(f.id);
            // The interests that brought them together: high for the field, and high for this person.
            const shared = RIASEC.map((t, n) => ({ t, theirs: FIELD_PROFILES[f.id][n], yours: r.interests[n].percentile - 50 })).filter((x) => x.theirs > 0.1 && x.yours > 5).map((x) => ({ ...x, pull: x.theirs * x.yours })).sort((a, b) => b.pull - a.pull).slice(0, 2).map((x) => x.t);
            return (
              <li key={f.id} className="break-inside-avoid overflow-hidden rounded-2xl border border-border bg-card">
                <div className="grid gap-8 p-6 md:p-9 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="font-serif text-5xl font-medium leading-none text-primary">{i + 1}</span>
                      <span className={cn("rounded-full px-3 py-1 text-sm font-semibold", f.fit === "Strong match" ? "bg-emerald/12 text-emerald" : f.fit === "Good match" ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground")}>{f.fit}</span>
                    </div>
                    <h3 className="mt-4 text-2xl font-semibold tracking-[-0.015em]">{f.label}</h3>
                    <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{g.study}</p>
                    {shared.length > 0 && <p className="mt-4 text-[15px]">You share {listed(shared.map((t) => `a ${t.name.toLowerCase()} side`))} with people who studied this.</p>}
                  </div>
                  <dl className="space-y-5 text-[15px] leading-relaxed">
                    <div>
                      <dt className="text-muted-foreground">Where it leads</dt>
                      <dd className="mt-0.5 font-medium">{g.jobs.slice(0, 4).join(", ")}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Try it this month</dt>
                      <dd className="mt-0.5 font-medium">{g.tryIt}</dd>
                    </div>
                  </dl>
                </div>
                <div className="flex flex-wrap gap-x-7 gap-y-2 border-t border-border bg-canvas px-6 py-4 text-[15px] font-semibold text-primary md:px-9 print:hidden">
                  <Link href={`/guidance/choose-a-field?field=${f.id}`} className="underline-offset-4 hover:underline">Read about this field</Link>
                  <Link href={`/build-profile?field=${f.id}`} className="underline-offset-4 hover:underline">Courses and volunteering</Link>
                  <Link href={`/find?q=${g.search}`} className="underline-offset-4 hover:underline">Scholarships</Link>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
          After those: {r.fields.slice(3, 6).map((f) => f.label).join(", ")}. A low place means your interests differ from theirs, not that you cannot do it.
        </p>
      </section>

      <section className="border-y border-border bg-canvas">
        <div className="page-shell grid gap-x-16 gap-y-14 py-16 md:py-20 lg:grid-cols-2">
          <div>
            <h2 className="heading-section">What you enjoy</h2>
            <ul className="mt-8 space-y-6">
              {[...r.interests].sort((a, b) => b.percentile - a.percentile).map((i) => {
                const t = type(i.id);
                return (
                  <li key={i.id} className="break-inside-avoid">
                    <div className="flex items-baseline justify-between gap-4">
                      <p className="text-lg font-semibold">{t.name}</p>
                      <p className="text-[15px] tabular-nums text-muted-foreground">{i.percentile}</p>
                    </div>
                    <div className="relative mt-2 h-2.5 rounded-full bg-border/70">
                      <div className="report-bar h-full rounded-full" style={{ width: `${Math.max(i.percentile, 2)}%`, background: t.color }} />
                      <span aria-hidden className="absolute left-1/2 top-[-3px] h-4 w-px bg-foreground/40" />
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Found in {t.places}.</p>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <h2 className="heading-section">How you work</h2>
            <ul className="mt-8 divide-y divide-border border-y border-border">
              {r.styles.map((s) => {
                const d = STYLES.find((x) => x.id === s.id)!;
                return (
                  <li key={s.id} className="break-inside-avoid py-5">
                    <div className="flex items-center justify-between gap-5">
                      <p className="text-lg font-semibold">{d.name}</p>
                      <div role="img" aria-label={`${s.score.toFixed(1)} out of 5`} className="relative h-2.5 w-36 rounded-full bg-border/70">
                        <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-background bg-primary shadow" style={{ left: `${((s.score - 1) / 4) * 100}%` }} />
                      </div>
                    </div>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{d[s.level]}</p>
                  </li>
                );
              })}
            </ul>
            {answers.motives.length > 0 && (
              <div className="mt-10 break-inside-avoid">
                <h3 className="text-lg font-semibold">Questions to ask people in these jobs</h3>
                <ul className="mt-4 space-y-4">
                  {MOTIVES.filter((m) => answers.motives.includes(m.id)).map((m) => (
                    <li key={m.id} className="border-l-2 border-primary pl-4">
                      <p className="text-[15px] font-medium">{m.ask}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">Because you chose: {m.label.toLowerCase()}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="page-shell py-12">
        <p className="max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
          Use this to start a talk with your family, a teacher or a counsellor, not to end one. It measures interest, not ability, and interests change. Questions: RIASEC Markers and Mini-IPIP, both in the public domain.{" "}
          <a href="https://openpsychometrics.org/tests/RIASEC/" target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline print:hidden">About the scale <ArrowUpRight className="size-3.5" /></a>
        </p>
        <Link href="/guidance/choose-a-field" className={cn(buttonStyles({ variant: "outline", size: "lg" }), "mt-6 print:hidden")}>See all nine fields <ArrowRight className="size-4" /></Link>
      </div>
      <div className="print:hidden">
        <NextSteps
          title="Test the result in real life"
          steps={[
            { label: "Try your first field", note: "Free courses, volunteering and competitions that fit it.", href: `/build-profile?field=${top[0].id}` },
            { label: "Talk it through", note: "Take your report to someone who works in the field.", href: "/counsellors?topic=field" },
            { label: "See who pays for it", note: `Open scholarships in ${inSentence(top[0].label)}.`, href: `/find?q=${fieldGuide(top[0].id).search}` },
          ]}
        />
      </div>
    </div>
  );
}
