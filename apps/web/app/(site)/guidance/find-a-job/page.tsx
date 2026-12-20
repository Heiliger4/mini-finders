import type { Metadata } from "next";
import { ArrowUpRight, ShieldAlert } from "lucide-react";
import { Band, GuideHero, NextSteps } from "@/components/guidance/kit";
import { CvCheck, HeadlineBuilder } from "@/components/guidance/tools/CvCheck";
import { CvVisual } from "@/components/guidance/visuals";
import { ButtonLink } from "@/components/ui/button-link";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Find a Job: CV Check, LinkedIn and Where to Look";
const description = "Check your CV against eight rules in your browser, write a LinkedIn headline and use job boards that cost nothing. For graduates and professionals.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/find-a-job" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/find-a-job" } };

const BOARDS = [
  ["Ethiojobs", "Jobs in Ethiopia, from companies and charities", "https://ethiojobs.net"],
  ["HaHuJobs", "Jobs in Ethiopia, many for new graduates", "https://hahu.jobs"],
  ["LinkedIn Jobs", "Set an alert and follow ten employers you would like", "https://www.linkedin.com/jobs"],
  ["ReliefWeb", "Humanitarian and development jobs, filter by country", "https://reliefweb.int/jobs"],
  ["UN Careers", "Jobs and internships at the UN", "https://careers.un.org"],
  ["African Union", "Posts at the AU, many based in Addis Ababa", "https://jobs.au.int"],
  ["Idealist", "Charity jobs, internships and volunteering worldwide", "https://www.idealist.org"],
  ["Europass", "A free CV maker that European employers know", "https://europass.europa.eu/en/create-europass-cv"],
];

export default function FindAJobPage() {
  return (
    <>
      <GuideHero
        back={{ href: "/professional-guidance", label: "Professional guidance" }}
        title="Give them a reason to call you"
        lead="The first look at a CV takes seconds. Make those seconds land on something you did, with a number next to it."
        actions={<><ButtonLink href="#cv" size="lg">Check my CV</ButtonLink><ButtonLink href="#boards" variant="outline" size="lg">Where to look</ButtonLink></>}
        visual={<CvVisual />}
      />
      <Band id="cv" title="Check your CV" lead="Eight things a recruiter notices first. No account, no upload."><CvCheck /></Band>
      <Band tone="tint" title="Write your LinkedIn headline" lead="It is the one line people see in every search. Say what you do and prove it."><HeadlineBuilder /></Band>
      <Band id="boards" title="Where to look" lead="Every board here is free for people looking for work.">
        <ul className="grid gap-x-12 border-t border-border md:grid-cols-2">
          {BOARDS.map(([name, note, href]) => (
            <li key={name} className="border-b border-border">
              <a href={href} target="_blank" rel="noreferrer noopener" className="group flex items-center justify-between gap-5 py-5">
                <span><span className="block text-xl font-semibold tracking-[-0.01em] group-hover:text-primary">{name}</span><span className="mt-0.5 block text-[15px] text-muted-foreground">{note}</span></span>
                <ArrowUpRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex gap-4 rounded-2xl bg-amber/10 p-6 md:p-8">
          <ShieldAlert className="mt-0.5 size-6 shrink-0 text-amber" />
          <p className="max-w-3xl text-[16px] leading-relaxed"><strong>Never pay to get a job.</strong> A real employer does not ask for money for a form, a uniform, a visa or an interview. If they do, or if they only write from a private email or Telegram account, stop and check with the company itself.</p>
        </div>
      </Band>
      <NextSteps
        title="Get ready for the call"
        steps={[
          { label: "Practise the interview", note: "Ten questions and a ninety-second clock.", href: "/guidance/essays-and-interviews#practise" },
          { label: "Get your CV read", note: "Counsellors who help with job applications.", href: "/counsellors?audience=graduates&topic=jobs" },
          { label: "Fill a gap", note: "Internships and volunteering that give you something to write down.", href: "/build-profile?kind=internship,volunteer" },
        ]}
      />
    </>
  );
}
