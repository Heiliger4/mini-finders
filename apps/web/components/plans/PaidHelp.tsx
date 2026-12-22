"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Check, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ButtonLink } from "@/components/ui/button-link";

/** Paid help: counsellors, admission help, essay and interview practice, the university shortlist. */
export type HelpFeature = "counsellors" | "admissionHelp" | "practice" | "shortlist";

/**
 * Whether this person may use a paid help feature. Admins, staff and counsellors always may.
 * `ready` is false until the account is known, so a page does not flash its lock.
 */
export function useHelp(feature: HelpFeature) {
  const { me, loading } = useAuth();
  const signedIn = Boolean(me?.user);
  const allowed = signedIn && Boolean(me?.isAdmin || me?.isManager || me?.isCounsellor || me?.features?.[feature]);
  return { allowed, signedIn, ready: !loading };
}

/** Runs `go` when the plan allows it; otherwise says what is needed and where to get it. */
export function useHelpAction(feature: HelpFeature, what: string) {
  const { allowed, signedIn } = useHelp(feature);
  const router = useRouter();
  return (go: () => void) => {
    if (allowed) return go();
    if (!signedIn) return toast(`Sign in to ${what}`, { description: "Then choose a plan. Basic is enough.", action: { label: "Sign in", onClick: () => router.push("/auth") } });
    toast(`${what[0].toUpperCase()}${what.slice(1)} comes with a paid plan`, { description: "Basic and up include it.", action: { label: "See plans", onClick: () => router.push("/pricing") } });
  };
}

/**
 * A whole page that comes with a paid plan. Free accounts and visitors see only what it is and
 * how to get it, never the page itself.
 */
export function PaidPage({ feature, title, note, gets, children }: { feature: HelpFeature; title: string; note: string; gets: string[]; children: ReactNode }) {
  const { allowed, signedIn, ready } = useHelp(feature);
  if (!ready) return <div className="min-h-[70dvh]" />;
  if (allowed) return <>{children}</>;
  return (
    <section className="relative overflow-hidden border-b border-border bg-canvas">
      <div aria-hidden className="guide-grid absolute inset-0" />
      <div className="page-shell relative grid min-h-[70dvh] items-center gap-12 py-16 md:py-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-[13px] font-semibold text-primary">
            <Lock className="size-3.5" /> Basic, Pro and Premium
          </span>
          <h1 className="heading-page mt-5 text-balance">{title}</h1>
          <p className="lede mt-4 max-w-xl">{note}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {signedIn ? (
              <ButtonLink href="/pricing" size="lg"><Sparkles className="size-4" /> See plans</ButtonLink>
            ) : (
              <>
                <ButtonLink href="/auth" size="lg">Sign in</ButtonLink>
                <ButtonLink href="/pricing" variant="outline" size="lg">See plans</ButtonLink>
              </>
            )}
          </div>
          {!signedIn && <p className="mt-4 text-[13px] text-muted-foreground">Already have a paid plan? Sign in and this page opens.</p>}
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_24px_60px_-24px_hsl(var(--shadow)/0.3)] sm:p-8">
          <p className="text-sm font-semibold">With a paid plan you get</p>
          <ul className="mt-4 space-y-3">
            {gets.map((g) => (
              <li key={g} className="flex items-start gap-3 text-[15px] leading-relaxed">
                <Check className="mt-1 size-4 shrink-0 text-primary" /> {g}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
