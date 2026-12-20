import type { Metadata } from "next";
import { Band, GuideHero, NextSteps } from "@/components/guidance/kit";
import { LiveListings } from "@/components/guidance/tools/LiveListings";
import { CircleVisual } from "@/components/guidance/visuals";
import { ButtonLink } from "@/components/ui/button-link";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Fellowships: What They Are and Which Are Open";
const description = "How a fellowship differs from a scholarship, the four main kinds, how to read a call in five minutes, and the fellowships open now.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/fellowships" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/fellowships" } };

const COMPARE = [
  ["It pays for", "A course of study", "Your time, a project or research"],
  ["You end with", "A degree", "Work you can show, and a network"],
  ["They choose you for", "Grades and potential", "What you have done and plan to do"],
  ["Typical length", "One to four years", "One month to two years"],
  ["Usual stage", "Before or after a first degree", "After some years of work or a higher degree"],
];
const KINDS = [
  ["Leadership", "For people who already lead something", "Short programmes with training, mentors and other leaders. Often you keep your job."],
  ["Research", "For people with a master's or PhD", "Time, a desk and a supervisor at a university or institute. Bring a clear question."],
  ["Professional", "For people in a set field", "Journalists, health workers, engineers or teachers work inside another organisation for a few months."],
  ["Protection", "For people who cannot work safely at home", "Places for researchers, writers and activists at risk. They treat applications in confidence."],
];
const ASK = ["Who can apply: country, age, years of work?", "What exactly does it pay, and for how long?", "Must you leave your job, or move?", "What do they want you to have done by the end?", "How many people applied last time, and how many got in?"];

export default function FellowshipsPage() {
  return (
    <>
      <GuideHero
        back={{ href: "/professional-guidance", label: "Professional guidance" }}
        title="A fellowship backs the person, not the degree"
        lead="It pays for time to lead, research or build something, and puts you among people doing the same. Some last a month, some two years."
        actions={<><ButtonLink href="#open" size="lg">See what is open</ButtonLink><ButtonLink href="#kinds" variant="outline" size="lg">Find my kind</ButtonLink></>}
        visual={<CircleVisual />}
      />
      <Band title="Scholarship or fellowship?">
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[40rem] text-left text-[16px]">
            <thead><tr className="border-b border-border text-lg"><th className="w-1/4 p-5 md:px-8"><span className="sr-only">Question</span></th><th className="p-5 font-semibold">Scholarship</th><th className="bg-primary-soft p-5 font-semibold text-primary">Fellowship</th></tr></thead>
            <tbody>{COMPARE.map(([q, a, b]) => <tr key={q} className="border-b border-border last:border-b-0"><th scope="row" className="p-5 font-medium text-muted-foreground md:px-8">{q}</th><td className="p-5 leading-relaxed">{a}</td><td className="bg-primary-soft/50 p-5 leading-relaxed">{b}</td></tr>)}</tbody>
          </table>
        </div>
      </Band>
      <Band id="kinds" tone="tint" title="Four kinds">
        <ul className="grid gap-5 md:grid-cols-2">
          {KINDS.map(([t, who, b], i) => (
            <li key={t} className="rounded-2xl border border-border bg-card p-7 md:p-9">
              <span aria-hidden className="block h-1.5 w-14 rounded-full" style={{ background: ["#1949c8", "#c2571b", "#15803d", "#8a3ab9"][i] }} />
              <h3 className="mt-5 font-serif text-3xl font-medium tracking-[-0.015em]">{t}</h3>
              <p className="mt-2 text-[16px] font-semibold">{who}</p>
              <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{b}</p>
            </li>
          ))}
        </ul>
      </Band>
      <Band id="open" title="Open now"><LiveListings query="type=fellowships" noun="fellowships" /></Band>
      <Band tone="tint" title="Read a call in five minutes" lead="Answer these from the page. If one is missing, write to them before you write the application.">
        <ol className="max-w-3xl divide-y divide-border border-y border-border">
          {ASK.map((q, i) => <li key={q} className="flex items-baseline gap-6 py-5 text-xl"><span className="font-serif text-3xl font-medium tabular-nums text-primary">{i + 1}</span>{q}</li>)}
        </ol>
      </Band>
      <NextSteps
        title="Show what you will do with it"
        steps={[
          { label: "Build your story", note: "Fellowships choose people by what they have already done.", href: "/guidance/essays-and-interviews#story" },
          { label: "Talk to a counsellor", note: "Get your idea questioned before the panel does it.", href: "/counsellors?audience=graduates" },
          { label: "PhD and research funding", note: "If you want a degree at the end.", href: "/find?type=phd" },
        ]}
      />
    </>
  );
}
