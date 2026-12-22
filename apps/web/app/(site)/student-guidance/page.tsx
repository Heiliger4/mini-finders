import type { Metadata } from "next";
import { GuidancePage, type Stage } from "@/components/guidance/GuidancePage";
import { DraftVisual } from "@/components/guidance/visuals";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Scholarship Guidance: Find One, Apply, Get In";
const description = "A month-by-month scholarship timeline, essays and interviews, a university shortlist and help with applications. For first degrees, master's, PhDs and people already working.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/student-guidance" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/student-guidance" } };

const STAGES: Stage[] = [
  {
    title: "For a first degree",
    body: "Most awards for undergraduates close a year before you start. Begin while you are still at school.",
    steps: [
      { label: "Your timeline", note: "What closes each month, and the papers to collect.", href: "/guidance/timeline" },
      { label: "Scholarships for a first degree", note: "Sorted by the nearest deadline.", href: "/find?type=undergraduate&sort=deadline" },
      { label: "Build your profile", note: "Competitions, courses and volunteering that panels look for.", href: "/build-profile" },
      { label: "University shortlist", note: "Where your grades and budget can get you in.", href: "/universities" },
    ],
  },
  {
    title: "For a master's or PhD",
    body: "Good grades get you read. What you did outside class, and a clear plan, get you chosen.",
    steps: [
      { label: "Funds for a master's", note: "See what each fund pays and asks for.", href: "/funds?level=masters" },
      { label: "PhD funding", note: "Doctoral awards and funded positions.", href: "/find?type=phd&sort=deadline" },
      { label: "Essays and interviews", note: "Build your story and practise out loud.", href: "/guidance/essays-and-interviews" },
      { label: "Read how your fund works", note: "Guides written from the official pages, with videos.", href: "/guides" },
    ],
  },
  {
    title: "Already working",
    body: "Several big awards ask for two or more years of work. Your experience is the strongest part of your application.",
    steps: [
      { label: "Fellowships", note: "Short, paid programmes for professionals.", href: "/guidance/fellowships" },
      { label: "Get help with applications", note: "A counsellor goes through it with you.", href: "/admission-help" },
    ],
  },
];

export default function StudentGuidancePage() {
  return (
    <GuidancePage
      title="You found a scholarship. Now what?"
      lead="What closes each month, help with the essay and interview, and someone to check your papers. Free, for any country."
      doorsTitle="What applicants ask us most"
      doors={[
        { title: "Your timeline", body: "The scholarships that close in each of the next twelve months, and a checklist for your papers.", href: "/guidance/timeline", art: <RoadArt /> },
        { title: "Essays and interviews", body: "Turn weak sentences into strong ones, then answer the panel against the clock.", href: "/guidance/essays-and-interviews", art: <span className="block scale-[0.72]"><DraftVisual /></span> },
        { title: "Build your profile", body: "Volunteering, internships, free certificates and competitions that make an application stronger.", href: "/build-profile", art: <ProfileArt /> },
        { title: "University shortlist", body: "Your scores and budget against the real numbers of 1,080 universities.", href: "/universities", art: <ShortArt /> },
      ]}
      stages={STAGES}
      audience={["high-school", "university"]}
      topics={[]}
      counsellors={{ title: "Counsellors who have applied", body: "Send a message first. It costs nothing." }}
      next={{
        title: "One good step this week",
        steps: [
          { label: "See your timeline", note: "Find out how much time you have left.", href: "/guidance/timeline" },
          { label: "Find open scholarships", note: "Sorted by the nearest deadline.", href: "/find?funding=full&sort=deadline" },
          { label: "Read how your fund works", note: "Guides written from the official pages, with videos.", href: "/guides" },
        ],
      }}
    />
  );
}

/** A stack of things a student can do, as tickets. */
function ProfileArt() {
  return (
    <span aria-hidden className="mx-auto block w-72 space-y-3">
      {[["Volunteering", "UN Online Volunteering", "#15803d"], ["Certificate", "CS50x, Harvard", "#1949c8"], ["Internship", "Summer, Addis Ababa", "#c2571b"]].map(([k, v, c], i) => (
        <span key={k} className="flex items-center gap-4 rounded-xl border border-border bg-background px-5 py-3.5 shadow-md" style={{ marginLeft: i * 18, marginRight: -i * 18 }}>
          <span className="h-9 w-1.5 rounded-full" style={{ background: c }} />
          <span><span className="block text-sm text-muted-foreground">{k}</span><span className="block text-[15px] font-semibold">{v}</span></span>
        </span>
      ))}
    </span>
  );
}

/** The months before a start date. */
function RoadArt() {
  return (
    <span aria-hidden className="mx-auto block w-72 border-l-[3px] border-primary/30 pl-7">
      {[["Month 1", "Tests booked"], ["Month 4", "Papers ready"], ["Month 7", "Applications in"], ["Month 12", "On the plane"]].map(([y, t], i) => <span key={y} className="relative block pb-5 last:pb-0"><span className={`absolute -left-[37px] top-1 size-4 rounded-full border-[3px] border-background ${i === 0 ? "bg-primary" : "bg-primary/40"}`} /><span className="block font-serif text-2xl font-medium leading-none text-primary">{y}</span><span className="text-[16px] font-semibold">{t}</span></span>)}
    </span>
  );
}

/** Three universities, three chances. */
function ShortArt() {
  return (
    <span aria-hidden className="mx-auto block w-80 divide-y divide-border rounded-xl border border-border bg-background px-5 shadow-md">
      {[["Good chance", 82, "#15803d"], ["Possible", 54, "#1949c8"], ["Hard to get in", 11, "#c2571b"]].map(([t, n, c]) => <span key={t} className="block py-3.5"><span className="flex justify-between text-[15px] font-semibold"><span>{t}</span><span>{n}%</span></span><span className="mt-2 block h-2.5 rounded-full bg-border"><span className="block h-full rounded-full" style={{ width: `${n}%`, background: c as string }} /></span></span>)}
    </span>
  );
}
