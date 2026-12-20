import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { cn } from "@/lib/cn";

/** The band at the top of every public page: title, one sentence, and optional actions. */
export function PageHeader({
  title,
  description,
  children,
  aside,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className="border-b border-border bg-canvas">
      <div className="page-shell flex flex-col gap-6 py-10 md:flex-row md:items-end md:justify-between md:py-14">
        <div className="max-w-2xl">
          <h1 className="heading-page">{title}</h1>
          {description && <p className="lede mt-4">{description}</p>}
          {children && <div className="mt-7">{children}</div>}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
    </header>
  );
}

/** Heading row above a list or grid, with an optional "see all" button. */
export function SectionHeading({
  title,
  description,
  href,
  linkLabel = "View all",
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  href?: string;
  linkLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="max-w-2xl">
        <h2 className="heading-section">{title}</h2>
        {description && <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {href && (
        <ButtonLink href={href} variant="outline" size="lg" className="group border-primary text-primary hover:border-primary hover:bg-primary hover:text-primary-foreground max-sm:w-full">
          {linkLabel}
          <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" />
        </ButtonLink>
      )}
    </div>
  );
}
