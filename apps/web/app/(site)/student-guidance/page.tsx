import type { Metadata } from "next";
import { GuidancePage, type Stage } from "@/components/guidance/GuidancePage";
import { BranchVisual, DraftVisual, PassVisual } from "@/components/guidance/visuals";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Student Guidance: From High School to Studying Abroad";
const description = "Choose a field, build your profile and apply for scholarships. Steps for high school students, university students and those ready to study abroad.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/student-guidance" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/student-guidance" } };

const STAGES: Stage[] = [
  {
    title: "In high school",
    body: "You have time, and that is your advantage. Choose a direction, then start doing things that show it.",
    steps: [
      { label: "Choose your field", note: "Nine departments from the inside.", href: "/guidance/choose-a-field" },
      { label: "Career library", note: "45 careers: a normal day, and how to get there.", href: "/careers" },
      { label: "Natural stream", note: "Competitions, courses and volunteering that fit.", href: "/build-profile?stage=hs-natural" },
      { label: "Social stream", note: "Competitions, courses and volunteering that fit.", href: "/build-profile?stage=hs-social" },
      { label: "Study abroad after Grade 12", note: "Scholarships for a first degree.", href: "/find?type=undergraduate" },
    ],
  },
  {
    title: "In college or university",
    body: "Good grades get you read. What you did outside class gets you chosen.",
    steps: [
      { label: "Internships and volunteering", note: "Filter by your department.", href: "/build-profile?stage=college&kind=internship,volunteer" },
      { label: "Free certificates", note: "From universities and companies people recognise.", href: "/build-profile?stage=college&kind=certificate" },
      { label: "Funds for a master's", note: "See what each fund pays and asks for.", href: "/funds?level=masters" },
      { label: "Ask someone who has done it", note: "Counsellors who work with university students.", href: "/counsellors?audience=university" },
    ],
  },
  {
    title: "Ready to apply abroad",
    body: "Start with the fund's own rules, then the essay, then the interview. The visa comes last.",
    steps: [
      { label: "Read how your fund works", note: "Guides written from the official pages, with videos.", href: "/guides" },
      { label: "Find open scholarships", note: "Sorted by the nearest deadline.", href: "/find?funding=full&sort=deadline" },
      { label: "Essays and interviews", note: "Build a story and practise out loud.", href: "/guidance/essays-and-interviews" },
      { label: "Get help with applications", note: "A counsellor goes through it with you.", href: "/admission-help" },
      { label: "Make a month-by-month plan", note: "Tests, papers, visa and flight.", href: "/guidance/study-abroad" },
    ],
  },
];

export default function StudentGuidancePage() {
  return (
    <GuidancePage
      title="What should I do next?"
      lead="Whether you are choosing a stream in Grade 9 or packing for a master's abroad, start here."
      doorsTitle="What students ask us most"
      doors={[
        { title: "Choose a field", body: "Nine departments from the inside: what you study, where it leads, how to try it.", href: "/guidance/choose-a-field", art: <span className="mx-auto block w-72"><BranchVisual /></span> },
        { title: "Study abroad", body: "Pick a start date and get your own plan, month by month, with a paper checklist.", href: "/guidance/study-abroad", art: <span className="block scale-[0.74]"><PassVisual /></span> },
        { title: "Essays and interviews", body: "Turn weak sentences into strong ones, then answer the panel against the clock.", href: "/guidance/essays-and-interviews", art: <span className="block scale-[0.72]"><DraftVisual /></span> },
        { title: "Build your profile", body: "Volunteering, internships, free certificates and competitions for your stream or department.", href: "/build-profile", art: <ProfileArt /> },
        { title: "Career roadmap", body: "See what to learn for more than 300 jobs, in order, and plan your next fifteen years.", href: "/guidance/roadmap", art: <RoadArt /> },
        { title: "University shortlist", body: "Your scores and budget against the real numbers of 1,080 universities.", href: "/universities", art: <ShortArt /> },
      ]}
      stages={STAGES}
      audience={["high-school", "university"]}
      topics={[]}
      counsellors={{ title: "Counsellors for students", body: "Send a message first. It costs nothing." }}
      next={{
        title: "One good step this week",
        steps: [
          { label: "Take the career test", note: "Six minutes, and a report you can print.", href: "/guidance/test" },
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

/** The middle of a roadmap. */
function RoadArt() {
  return (
    <span aria-hidden className="mx-auto block w-72 border-l-[3px] border-primary/30 pl-7">
      {[["2027", "Get in"], ["2031", "First real job"], ["2033", "A funded master's"], ["2041", "Lead"]].map(([y, t], i) => <span key={y} className="relative block pb-5 last:pb-0"><span className={`absolute -left-[37px] top-1 size-4 rounded-full border-[3px] border-background ${i === 0 ? "bg-primary" : "bg-primary/40"}`} /><span className="block font-serif text-2xl font-medium leading-none text-primary">{y}</span><span className="text-[16px] font-semibold">{t}</span></span>)}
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
