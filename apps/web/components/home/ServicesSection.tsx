import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionHeading } from "@/components/layout/PageHeader";

const SERVICES = [
  { title: "Student guidance", body: "What to do next, from choosing a stream to packing for a master's abroad.", href: "/student-guidance", action: "Start here" },
  { title: "Professional guidance", body: "Change direction, find a job, or win funding that values your experience.", href: "/professional-guidance", action: "Start here" },
  { title: "Talk to a counsellor", body: "Book a session with someone who has done it, in your own language.", href: "/counsellors", action: "Find a counsellor" },
  { title: "Build your profile", body: "Volunteering, internships and free certificates for your stream or department.", href: "/build-profile", action: "See opportunities" },
];

/** What Finders offers besides the list of scholarships. */
export function ServicesSection() {
  return (
    <section className="border-b border-border bg-canvas">
      <div className="page-shell py-16 md:py-20">
        <SectionHeading title="More than a list of scholarships" description="Finding a scholarship is the start. These help you win it." />
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SERVICES.map((s) => (
            <li key={s.href}>
              <Link href={s.href} className="group flex h-full flex-col rounded-xl border border-border bg-card p-6 transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-lg">
                <span className="text-xl font-semibold tracking-[-0.01em]">{s.title}</span>
                <span className="mb-6 mt-2 text-[15px] leading-relaxed text-muted-foreground">{s.body}</span>
                <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  {s.action} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[15px] text-muted-foreground">
          Won a scholarship yourself?{" "}
          <Link href="/become-a-counsellor" className="font-semibold text-primary underline-offset-4 hover:underline">Become a counsellor</Link>
        </p>
      </div>
    </section>
  );
}
