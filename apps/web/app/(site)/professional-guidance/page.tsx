import type { Metadata } from "next";
import { GuidancePage, type Stage } from "@/components/guidance/GuidancePage";
import { CircleVisual, CvVisual, OverlapVisual, YearsVisual } from "@/components/guidance/visuals";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Professional Guidance: Career Change, Jobs and Funded Study";
const description = "Change direction, get your next job, or win funding that rewards work experience. Counsellors, free certificates and fellowships for graduates and professionals.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/professional-guidance" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/professional-guidance" } };

const STAGES: Stage[] = [
  {
    title: "Change direction",
    body: "Before you pay for a degree, find out what the new field asks for and test it with something small.",
    steps: [
      { label: "Find the overlap", note: "What you already carry to a new field.", href: "/guidance/change-direction" },
      { label: "Learn a skill for free", note: "Certificates you can finish around a job.", href: "/build-profile?kind=certificate" },
    ],
  },
  {
    title: "Get your next job",
    body: "A CV that fits the role, a clear LinkedIn page and practice with real questions.",
    steps: [
      { label: "Check your CV", note: "Eight checks, done in your browser.", href: "/guidance/find-a-job" },
      { label: "Internships and volunteering", note: "A way in when you lack experience in the field.", href: "/build-profile?kind=internship,volunteer" },
    ],
  },
  {
    title: "Study with funding",
    body: "Several large funds want people who have already worked. Your years of experience count here.",
    steps: [
      { label: "Awards that ask for work experience", note: "Your job history is a requirement.", href: "/find?experience=required" },
      { label: "Fellowships", note: "For professionals and researchers.", href: "/find?type=fellowships" },
      { label: "Chevening and Ireland Fellows", note: "How both judge your experience, step by step.", href: "/guides?fund=chevening,ireland" },
      { label: "PhD and research", note: "Funded places, and help with your proposal.", href: "/find?type=phd" },
    ],
  },
];

export default function ProfessionalGuidancePage() {
  return (
    <GuidancePage
      title="Your next move, with a plan"
      lead="For graduates and people already working: a new field, a better job, or a funded degree that values your experience."
      doorsTitle="Four ways forward"
      doors={[
        { title: "Change direction", body: "See what you already carry, three jobs within reach, and whether you need a degree.", href: "/guidance/change-direction", art: <span className="mx-auto block w-80"><OverlapVisual /></span> },
        { title: "Find a job", body: "Check your CV in your browser, write a headline and see where to look.", href: "/guidance/find-a-job", art: <span className="block scale-[0.68]"><CvVisual /></span> },
        { title: "Funded study", body: "Slide your years of work and see which scholarships you meet.", href: "/guidance/funded-study", art: <span className="mx-auto block w-80"><YearsVisual /></span> },
        { title: "Fellowships", body: "What they are, the four kinds, and which are open now.", href: "/guidance/fellowships", art: <span className="mx-auto block w-80"><CircleVisual /></span> },
      ]}
      stages={STAGES}
      audience={["graduates"]}
      topics={["career", "jobs"]}
      counsellors={{ title: "Counsellors for professionals", body: "They help with career direction, job applications and interviews." }}
      next={{
        title: "An hour a day is enough to start",
        steps: [
          { label: "Try a new field for 30 days", note: "Six small tasks, while you keep your job.", href: "/guidance/change-direction" },
          { label: "Check your CV", note: "Eight things a recruiter notices first.", href: "/guidance/find-a-job" },
          { label: "See which funds value your years", note: "Chevening, Ireland Fellows, DAAD EPOS and more.", href: "/guidance/funded-study" },
        ],
      }}
    />
  );
}
