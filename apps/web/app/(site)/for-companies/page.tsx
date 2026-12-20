import type { Metadata } from "next";
import { OrgPage } from "@/components/groups/OrgPage";
import { Band } from "@/components/guidance/kit";
import { DEFAULT_OG } from "@/lib/seo";

const title = "See How Your Team Works";
const description = "A six-minute test for teams. See together what people enjoy and how they work, and talk about who does what. Nobody's own answers are shown.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/for-companies" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/for-companies" } };

export default function ForCompaniesPage() {
  return (
    <OrgPage
      kind="company"
      title="A team that knows how it works"
      lead="Six minutes each. Then you see the team together: what people enjoy, how they like to work, and what they want from the job."
      visual={<TeamVisual />}
      how={[["Ask for access", "Tell us about your team. We read each request by hand."], ["Make a team", "Get a code and send it to everyone."], ["People answer", "Without a name. Each person gets their own private report."], ["Read it together", "After five answers the team's page opens, with questions for a meeting."]]}
      form={{ title: "Start with one team", lead: "For managers and people who work in HR." }}
      next={[{ label: "Take the test yourself", note: "See what your team will see.", href: "/guidance/test" }, { label: "Programmes for your people", note: "Courses for people with experience, with real prices.", href: "/programmes?kind=executive" }, { label: "Help for one person", note: "Counsellors who work with professionals.", href: "/counsellors?audience=graduates" }]}
    >
      <Band tone="tint" title="Good for, and not for">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-7 md:p-9"><h3 className="font-serif text-3xl font-medium">Use it to</h3><ul className="mt-5 space-y-3 text-[17px] leading-relaxed">{["Share tasks so more people do what they enjoy", "Understand why some like a plan and others like a surprise", "Start a talk about what people want from work", "See what is missing before you add someone"].map((t) => <li key={t} className="border-l-2 border-[#15803d] pl-4">{t}</li>)}</ul></div>
          <div className="rounded-2xl border border-border bg-card p-7 md:p-9"><h3 className="font-serif text-3xl font-medium">Do not use it to</h3><ul className="mt-5 space-y-3 text-[17px] leading-relaxed">{["Hire, promote, pay or dismiss anyone", "Find out who gave which answer", "Measure how good someone is at the job", "Decide for people what they should do"].map((t) => <li key={t} className="border-l-2 border-destructive pl-4">{t}</li>)}</ul></div>
        </div>
        <p className="mt-8 max-w-3xl text-[16px] leading-relaxed text-muted-foreground">It measures interest and style, and has not been tested for choosing employees. That is why we never show one person&apos;s answers to a company.</p>
      </Band>
    </OrgPage>
  );
}

/** The team as dots between two ends. */
function TeamVisual() {
  const rows: [string, string, number[]][] = [["Quiet", "With people", [12, 22, 30, 55, 78, 88]], ["Task first", "People first", [40, 52, 60, 66, 74, 90]], ["Flexible", "Planned", [10, 18, 70, 76, 84, 92]], ["Practical", "Ideas", [25, 34, 38, 58, 64, 82]]];
  return (
    <div aria-hidden className="mx-auto max-w-lg space-y-7 rounded-2xl border border-border bg-background p-8 shadow-xl">
      {rows.map(([a, b, dots], r) => (
        <div key={a}>
          <div className="flex justify-between text-[15px] font-semibold"><span>{a}</span><span>{b}</span></div>
          <div className="relative mt-3 h-8"><span className="absolute inset-x-0 top-1/2 h-px bg-border" />{dots.map((x) => <span key={x} className="absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background" style={{ left: `${x}%`, background: ["#1949c8", "#15803d", "#c2571b", "#8a3ab9"][r] }} />)}</div>
        </div>
      ))}
    </div>
  );
}
