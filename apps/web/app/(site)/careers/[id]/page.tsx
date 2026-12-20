import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PROFILE_FIELDS, RIASEC } from "@finders/shared";
import { Band, NextSteps } from "@/components/guidance/kit";
import { ButtonLink } from "@/components/ui/button-link";
import { career, CAREERS, PLACES } from "@/lib/careers";
import { fieldGuide, inSentence } from "@/lib/fields";
import { DEFAULT_OG } from "@/lib/seo";
import { CareerCard } from "../CareersClient";

export const dynamicParams = false;
export const generateStaticParams = () => CAREERS.map(({ id }) => ({ id }));
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = career((await params).id);
  if (!c) return {};
  const title = `How to Become a ${c.name}`;
  const description = `${c.line} What to study, a normal day, the skills you need and a first step.`;
  return { title, description, alternates: { canonical: `/careers/${c.id}` }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: `/careers/${c.id}` } };
}

export default async function CareerPage({ params }: Props) {
  const c = career((await params).id);
  if (!c) notFound();
  const f = fieldGuide(c.field);
  const field = PROFILE_FIELDS.find((x) => x.id === c.field)!.label;
  const near = CAREERS.filter((x) => x.id !== c.id)
    .map((x) => ({ x, n: (x.field === c.field ? 2 : 0) + x.types.filter((t) => c.types.includes(t)).length + (x.place === c.place ? 1 : 0) }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .map(({ x }) => x);
  const road: [string, string][] = [
    ["At school", `${f.stream === "natural" ? "Natural" : "Social"} stream. ${f.subjects.slice(0, 3).join(", ")}.`],
    [`${c.years} years`, c.path],
    ["Then", c.master ? "Two years of work, then a master's. Many are fully funded." : "Start work. A master's can come later, if you want to lead or teach."],
  ];
  return (
    <>
      <header className="relative overflow-hidden border-b border-border bg-canvas">
        <div aria-hidden className="guide-grid absolute inset-0" />
        <div className="page-shell relative py-10 md:py-16">
          <Link href="/careers" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"><ArrowLeft className="size-4" /> Career library</Link>
          <h1 className="mt-6 font-serif text-[clamp(2.75rem,7vw,5rem)] font-medium leading-none tracking-[-0.03em]">{c.name}</h1>
          <p className="lede mt-5 max-w-xl">{c.line}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink size="lg" href={`/guidance/roadmap?career=${c.id}`}>Make my roadmap to this</ButtonLink>
            <ButtonLink size="lg" variant="outline" href={`/counsellors?topic=${c.field === "science" ? "research" : "field,career"}`}>Ask a counsellor</ButtonLink>
          </div>
        </div>
      </header>
      <div className="page-shell grid gap-12 py-14 md:py-20 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-20">
        <div className="space-y-12">
          <section><h2 className="heading-section">A normal day</h2><p className="mt-4 text-xl leading-relaxed">{c.day}</p></section>
          <section>
            <h2 className="heading-section">How to get there</h2>
            <ol className="mt-6 border-l-2 border-primary/30">
              {road.map(([when, what]) => (
                <li key={when} className="relative pb-7 pl-7 last:pb-0">
                  <span aria-hidden className="absolute -left-[9px] top-1.5 size-4 rounded-full border-[3px] border-background bg-primary" />
                  <p className="font-semibold">{when}</p>
                  <p className="mt-1 text-[16px] leading-relaxed text-muted-foreground">{what}</p>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-sm text-muted-foreground">Lengths are the usual ones in Ethiopia. Check with the university, because programmes change.</p>
          </section>
          <section className="rounded-2xl bg-primary p-7 text-primary-foreground md:p-9">
            <h2 className="font-serif text-3xl font-medium tracking-[-0.015em]">Try it this month</h2>
            <p className="mt-3 text-lg leading-relaxed">{c.start}</p>
          </section>
        </div>
        <dl className="h-fit divide-y divide-border border-y border-border">
          <Fact label="Department"><Link href={`/guidance/choose-a-field?field=${c.field}`} className="text-primary underline-offset-4 hover:underline">{field}</Link></Fact>
          <Fact label="Skills to build">{c.skills.join(", ")}</Fact>
          <Fact label="Where you work">{PLACES.find((p) => p.id === c.place)!.label}{c.alone ? ". Many work for themselves" : ""}</Fact>
          <Fact label="Fits people who are">
            <span className="flex flex-wrap gap-x-4 gap-y-1.5">{c.types.map((id) => { const t = RIASEC.find((x) => x.id === id)!; return <span key={id} className="inline-flex items-center gap-2"><span aria-hidden className="size-3 rounded-full" style={{ background: t.color }} />{t.name}</span>; })}</span>
          </Fact>
          <Fact label="What people get wrong">{c.truth}</Fact>
        </dl>
      </div>
      <Band tone="tint" title="Close to this">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{near.map((x) => <li key={x.id}><CareerCard career={x} /></li>)}</ul>
      </Band>
      <NextSteps title="Open the first door" steps={[
        { label: "Courses, internships and volunteering", note: `Picked for ${inSentence(field)}.`, href: `/build-profile?field=${c.field}` },
        { label: "Scholarships", note: "Open now in this field.", href: `/find?q=${f.search}` },
        { label: "See if it fits you", note: "The free career test, about six minutes.", href: "/guidance/test" },
      ]} />
    </>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="py-5"><dt className="text-[15px] text-muted-foreground">{label}</dt><dd className="mt-1 text-lg font-semibold leading-snug">{children}</dd></div>;
}
