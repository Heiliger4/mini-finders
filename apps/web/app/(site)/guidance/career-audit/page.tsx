import type { Metadata } from "next";
import { Band, GuideHero, NextSteps } from "@/components/guidance/kit";
import { CareerAudit } from "@/components/guidance/tools/CareerAudit";
import { ButtonLink } from "@/components/ui/button-link";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Free Career Audit: Is Your Career Going Where You Want?";
const description = "Twelve honest questions in two minutes. See which part of your career is weakest and the three things to do first. Nothing leaves your browser.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/career-audit" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/career-audit" } };

export default function CareerAuditPage() {
  return (
    <>
      <GuideHero
        back={{ href: "/professional-guidance", label: "Professional guidance" }}
        title="Is your career moving, or only busy?"
        lead="Twelve questions, two minutes. You see which part is weakest, and what to do about it this month."
        actions={<ButtonLink href="#audit" size="lg">Start the audit</ButtonLink>}
        visual={<AuditVisual />}
      />
      <Band id="audit" title="Answer for the last twelve months" lead="Be honest. It stays in this browser."><CareerAudit /></Band>
      <NextSteps title="Keep going" steps={[
        { label: "Plan the next years", note: "A roadmap from where you are now.", href: "/guidance/roadmap" },
        { label: "Check your CV", note: "Eight things a recruiter notices first.", href: "/guidance/find-a-job#cv" },
        { label: "Talk to a counsellor", note: "For graduates and people already working.", href: "/counsellors?audience=graduates" },
      ]} />
    </>
  );
}

/** Four dials, one of them low. */
function AuditVisual() {
  return (
    <div aria-hidden className="mx-auto grid max-w-md grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-xl">
      {([["Direction", 0.8, "#1949c8"], ["Skills", 0.62, "#0f766e"], ["Proof", 0.25, "#b4232f"], ["People", 0.5, "#c2571b"]] as const).map(([name, v, color]) => (
        <div key={name} className="bg-background p-6 text-center">
          <svg viewBox="0 0 120 70" className="w-full">
            <path d="M12 62 A48 48 0 0 1 108 62" fill="none" className="stroke-border" strokeWidth="10" strokeLinecap="round" />
            <path d="M12 62 A48 48 0 0 1 108 62" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${v * 151} 200`} />
          </svg>
          <p className="mt-1 text-lg font-semibold">{name}</p>
        </div>
      ))}
    </div>
  );
}
