import type { Metadata } from "next";
import { OrgPage } from "@/components/groups/OrgPage";
import { Band } from "@/components/guidance/kit";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Career Guidance for Your School";
const description = "Give a whole class the career test, see every report in one place, and follow a six-session programme that needs no special training. Free for schools.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/for-schools" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/for-schools" } };

const SESSIONS = [
  ["What do you enjoy?", "Each student takes the career test on a phone or in the computer room.", "45 min", "The class code", "Everyone has a report."],
  ["Read your shape", "In pairs, students explain their two highest interests and give one example from life.", "40 min", "Reports, printed or on a phone", "One sentence: I like work where I can\u2026"],
  ["Look inside three careers", "Each student reads three careers in the library and finds one thing they would hate about each.", "45 min", "Career library", "A list of two careers to keep."],
  ["Ask someone real", "Invite two people from the town, such as a nurse and a shop owner. Students prepare the questions.", "60 min", "Two guests", "Three answers that surprised them."],
  ["Make a roadmap", "Students build their fifteen-year plan and choose the first two steps.", "45 min", "Career roadmap", "A printed plan, with two dates on it."],
  ["Show your family", "Students present the plan to a parent or a friend, who asks one hard question.", "40 min", "The plan", "One change they made after the question."],
];

export default function ForSchoolsPage() {
  return (
    <OrgPage
      kind="school"
      title="Every student leaves with a direction"
      lead="Give a class one code. Each student gets a report in six minutes, and you see the whole class in one place. Free for schools."
      visual={<ClassVisual />}
      how={[["Ask for access", "Tell us about your school. We read each request by hand."], ["Make a class", "Type its name, such as Grade 11 A, and get a six-letter code."], ["Write the code on the board", "Students open the page on any phone. They need no account and no email."], ["See the class", "Who leans to which stream, the fields that come up most, and every report."]]}
      form={{ title: "Bring it to your school", lead: "For teachers, directors and school counsellors." }}
      next={[{ label: "Take the test yourself", note: "Six minutes. You will know what your students see.", href: "/guidance/test" }, { label: "Read the career library", note: "Forty-five careers, in plain words.", href: "/careers" }, { label: "Learn to guide students", note: "A free course of six short parts.", href: "/counsellor-training" }]}
    >
      <Band tone="tint" title="Six sessions, ready to teach" lead="One a week. No special training, and almost nothing to print.">
        <ol className="divide-y divide-border border-y border-border">
          {SESSIONS.map(([t, b, time, need, end], i) => (
            <li key={t} className="grid gap-x-10 gap-y-3 py-7 md:grid-cols-[4rem_minmax(0,1.5fr)_minmax(0,1fr)]">
              <span className="font-serif text-5xl font-medium leading-none text-primary">{i + 1}</span>
              <div><h3 className="text-2xl font-semibold tracking-[-0.015em]">{t}</h3><p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">{b}</p></div>
              <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 self-center text-[15px]">{[["Time", time], ["You need", need], ["They leave with", end]].map(([k, v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
            </li>
          ))}
        </ol>
      </Band>
      <Band title="What we promise about students' answers">
        <ul className="grid gap-x-12 gap-y-8 md:grid-cols-3">
          {[["You see them, nobody else does", "Students read this before they begin and agree to it. They can also take the test in private."], ["You can delete them", "One student or the whole class, whenever you like."], ["It is a start, not a verdict", "The test says what a student enjoys. It does not measure ability. Please never use it to place or grade a student."]].map(([t, b]) => <li key={t} className="border-t-2 border-primary pt-5"><h3 className="text-xl font-semibold">{t}</h3><p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{b}</p></li>)}
        </ul>
      </Band>
    </OrgPage>
  );
}

/** A blackboard with the class code on it. */
function ClassVisual() {
  return (
    <div aria-hidden className="mx-auto max-w-lg">
      <div className="rounded-2xl border-[10px] border-[#8a5a32] bg-[#1f3d36] px-8 py-10 text-center text-[#eef5ef] shadow-2xl">
        <p className="text-xl opacity-85">Grade 11 A</p>
        <p className="mt-3 font-serif text-[clamp(2.75rem,8vw,4.5rem)] font-medium leading-none tracking-[0.08em]">K7M4QP</p>
        <p className="mt-5 text-lg opacity-85">Six minutes. No wrong answers.</p>
      </div>
      <div className="mx-auto mt-6 grid max-w-md grid-cols-8 gap-2.5">
        {Array.from({ length: 24 }, (_, i) => <span key={i} className="aspect-square rounded-full" style={{ background: ["#1949c8", "#15803d", "#c2571b", "#8a3ab9", "#0f766e", "#b4232f"][(i * 7 + (i >> 2)) % 6], opacity: i > 20 ? 0.2 : 1 }} />)}
      </div>
    </div>
  );
}
