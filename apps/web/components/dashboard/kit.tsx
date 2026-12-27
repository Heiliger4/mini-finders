import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

export type Fact = { icon: LucideIcon; label: string; value?: string | null; note?: string; /** False when there is nothing there yet. */ on?: boolean; href?: string };

/** The coloured opening of a dashboard page: what it is about, one action, and its numbers. */
export function Band({ title, note, action, facts, children }: { title: ReactNode; note?: ReactNode; action?: ReactNode; facts: Fact[]; children?: ReactNode }) {
  return (
    <section className="dash-band dash-rise overflow-hidden rounded-[1.25rem] bg-primary text-primary-foreground shadow-[0_12px_32px_-18px_hsl(var(--primary)/0.6)]">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 px-5 py-4">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>
          {note && <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-primary-foreground/85">{note}</p>}
        </div>
        {action}
      </div>
      {children}
      <dl className={cn("grid grid-cols-2 gap-px bg-primary-foreground/20", facts.length === 3 ? "xl:grid-cols-3" : "2xl:grid-cols-4")}>
        {facts.map(({ icon: Icon, label, value, note: small, on = true, href }) => (
          <div key={label} className="relative flex items-center gap-3 bg-[hsl(var(--primary-hover))] px-5 py-3">
            <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-lg max-sm:hidden", on ? "bg-primary-foreground text-primary" : "border border-dashed border-primary-foreground/60 text-primary-foreground")}><Icon className="size-4" /></span>
            <div className="min-w-0">
              <dt className="text-[12px] text-primary-foreground/80">{label}</dt>
              <dd className="truncate text-[15px] font-semibold tabular-nums">{value == null ? <Skeleton className="mt-1 h-6 w-16 bg-primary-foreground/25" /> : href ? <Link href={href} className="underline-offset-4 after:absolute after:inset-0 hover:underline">{value}</Link> : value}</dd>
              {small && <dd className="text-[12px] text-primary-foreground/80">{small}</dd>}
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
/** A button that stands on the blue. */
export const ON_BLUE = "bg-primary-foreground text-primary hover:bg-primary-foreground/90";

export function Panel({ icon: Icon, title, note, action, className, children }: { icon?: LucideIcon; title: ReactNode; note?: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn("dash-surface flex min-w-0 flex-col p-4 sm:p-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-start gap-3">
          {Icon && <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg border border-primary-border/70 bg-primary-soft text-primary"><Icon className="size-4" /></span>}
          <div className={cn("min-w-0", Icon && !note && "self-center")}>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
            {note && <p className="mt-0.5 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">{note}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="mt-4 flex min-w-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

export function Nothing({ icon: Icon, title, action, children }: { icon: LucideIcon; title: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl bg-canvas px-6 py-10 text-center">
      <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary"><Icon className="size-7" strokeWidth={1.5} /></span>
      <p className="mt-4 text-[15px] font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{children}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2.5">{action}</div>}
    </div>
  );
}
/** The same, when it is the whole page. */
export const NothingPage = (props: Parameters<typeof Nothing>[0]) => <div className="dash-panel flex min-h-96 rounded-2xl border border-border bg-card p-3 [&>div]:bg-transparent"><Nothing {...props} /></div>;

const TONES = { good: "bg-emerald/12 text-emerald", wait: "bg-amber/12 text-amber", bad: "bg-destructive/10 text-destructive", plain: "bg-muted text-muted-foreground", main: "bg-primary text-primary-foreground" };
export const Chip = ({ tone = "plain", className, children }: { tone?: keyof typeof TONES; className?: string; children: ReactNode }) => <span className={cn("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-[13px] font-medium", TONES[tone], className)}>{children}</span>;

/** A page with its choices in the left column. */
export const WithSide = ({ side, label, top, children }: { side: ReactNode; label: string; /** Few choices: the admin workspace draws them as tabs above the page. */ top?: boolean; children: ReactNode }) => (
  <div className={cn("grid grid-cols-1 gap-4 lg:grid-cols-[15.5rem_minmax(0,1fr)]", top && "side-top")}>
    <aside className={SIDE} aria-label={label}>{side}</aside>
    <div className="min-w-0">{children}</div>
  </div>
);

export function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cn("relative h-6 w-10 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", on ? "bg-primary" : "bg-input")}>
      <span className={cn("absolute left-0.5 top-0.5 size-5 rounded-full bg-primary-foreground shadow transition-transform", on && "translate-x-4")} />
    </button>
  );
}

/** A choice in the left column of a page. Drawn like the filters of the catalogue: plain dark text, and the number at the end. */
export function SideChoice({ on, onClick, icon: Icon, label, note, count, mark }: { on: boolean; onClick: () => void; icon?: LucideIcon; label: string; note?: string; count?: number; mark?: boolean }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("flex min-h-9.5 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors max-lg:w-auto max-lg:shrink-0", on ? "bg-primary-soft font-semibold text-primary" : "text-foreground hover:text-primary")}>
      {Icon && <Icon className={cn("size-4 shrink-0", !on && "text-muted-foreground")} />}
      <span className="min-w-0 flex-1"><span className="block truncate whitespace-nowrap leading-snug" title={label}>{label}{mark && <span className="ml-2 inline-block size-2 rounded-full bg-[#ffb802]" title="Not saved yet" />}</span>{note && <span className="mt-0.5 block text-[13px] font-normal leading-snug text-muted-foreground max-lg:hidden">{note}</span>}</span>
      {count !== undefined && <span className={cn("text-[13px] tabular-nums", on ? "text-primary" : count ? "text-muted-foreground" : "text-muted-foreground/60")}>{count.toLocaleString("en-US")}</span>}
    </button>
  );
}
export const SIDE = "dash-panel flex gap-0.5 rounded-2xl border border-border bg-card p-2.5 max-lg:overflow-x-auto max-lg:no-scrollbar lg:sticky lg:top-[calc(var(--nav-h)+1.25rem)] lg:flex-col lg:self-start lg:p-3.5";

/** Names a group of choices in the left column. */
export const SideLabel = ({ children }: { children: ReactNode }) => <p className="px-2.5 pb-1.5 pt-5 text-sm font-semibold text-foreground max-lg:hidden lg:mt-4 lg:border-t lg:border-border">{children}</p>;

/** A small switch between ways to show the same things. */
export function Two<T extends string>({ value, options, onChange }: { value: T; options: [T, string, LucideIcon?][]; onChange: (next: T) => void }) {
  return (
    <div role="group" className="flex h-10 shrink-0 rounded-lg border border-border bg-card p-1">
      {options.map(([id, label, Icon]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={cn("flex cursor-pointer items-center gap-1.5 rounded-md px-3 text-[13px] font-medium", value === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{Icon && <Icon className="size-4" />} {label}</button>)}
    </div>
  );
}
