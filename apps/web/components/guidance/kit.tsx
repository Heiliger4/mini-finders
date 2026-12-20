import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { cn } from "@/lib/cn";

/** Top of a guidance page: what it is for, on the left; the page's own drawing on the right. */
export function GuideHero({ back, title, lead, actions, visual }: { back: { href: string; label: string }; title: string; lead: string; actions: ReactNode; visual: ReactNode }) {
  return (
    <header className="relative overflow-hidden border-b border-border bg-canvas">
      <div aria-hidden className="guide-grid absolute inset-0" />
      <div className="page-shell relative grid items-center gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
        <div>
          <Link href={back.href} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            <ArrowLeft className="size-4" /> {back.label}
          </Link>
          <h1 className="mt-6 text-balance font-serif text-[clamp(2.5rem,5.4vw,4rem)] font-medium leading-[1.04] tracking-[-0.025em]">{title}</h1>
          <p className="lede mt-5 max-w-xl">{lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">{actions}</div>
        </div>
        <div className="guide-rise min-w-0">{visual}</div>
      </div>
    </header>
  );
}

export function Band({ id, title, lead, tone = "plain", children }: { id?: string; title: string; lead?: string; tone?: "plain" | "tint"; children: ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-[calc(var(--nav-h)+0.5rem)]", tone === "tint" && "border-y border-border bg-canvas")}>
      <div className="page-shell py-16 md:py-24">
        <div className="max-w-2xl">
          <h2 className="heading-section">{title}</h2>
          {lead && <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">{lead}</p>}
        </div>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

/** The end of every guidance page: three real next steps. */
export function NextSteps({ title, steps }: { title: string; steps: { label: string; note: string; href: string }[] }) {
  return (
    <section className="border-t border-border">
      <div className="page-shell grid gap-10 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-16">
        <h2 className="text-balance font-serif text-[clamp(2rem,3.6vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.02em]">{title}</h2>
        <ol className="border-t border-border">
          {steps.map((s) => (
            <li key={s.href + s.label} className="border-b border-border">
              <Link href={s.href} className="group flex items-center justify-between gap-6 py-6">
                <span>
                  <span className="block text-xl font-semibold tracking-[-0.01em] transition-colors group-hover:text-primary">{s.label}</span>
                  <span className="mt-1 block text-[15px] text-muted-foreground">{s.note}</span>
                </span>
                <span className="grid size-11 shrink-0 place-items-center rounded-full border border-primary-border bg-primary-soft text-primary transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                  <ArrowRight className="size-5" />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** An invitation to the career test, for pages where the choice is still open. */
export function TestInvite() {
  return (
    <div className="grid gap-8 overflow-hidden rounded-2xl bg-primary p-7 text-primary-foreground md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-10">
      <div className="max-w-xl">
        <h2 className="font-serif text-3xl font-medium tracking-[-0.015em]">Not sure what suits you?</h2>
        <p className="mt-2.5 text-[17px] leading-relaxed opacity-90">Answer 64 short questions about what you enjoy and how you work. You get a full report in about six minutes, free.</p>
      </div>
      <ButtonLink href="/guidance/test" size="lg" variant="outline" className="border-transparent bg-background text-foreground hover:bg-background/90">
        Take the career test <ArrowRight className="size-4" />
      </ButtonLink>
    </div>
  );
}
