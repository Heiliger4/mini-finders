"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { Check, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ButtonLink } from "@/components/ui/button-link";

/** Paid help: counsellors, admission help, essay and interview practice, the university shortlist. */
export type HelpFeature = "counsellors" | "admissionHelp" | "practice" | "shortlist" | "quill" | "adFree" | "writer";
/** Features every plan has unless the admin turns them off for it. */
type BaseFeature = "chat" | "saves" | "applications" | "professors" | "resumeChat" | "ownApiChat";
const BASE = new Set<string>(["chat", "saves", "applications", "professors", "resumeChat", "ownApiChat"]);

/**
 * Whether this person may use a paid help feature. Admins, staff and counsellors always may.
 * `ready` is false until the account is known, so a page does not flash its lock.
 */
export function useHelp(feature: HelpFeature | BaseFeature) {
  const { me, loading } = useAuth();
  const signedIn = Boolean(me?.user);
  const feats = me?.features as Record<string, unknown> | undefined;
  // Without a feature list the account keeps the everyday features, as the dashboard does.
  const has = feats ? Boolean(feats[feature]) : BASE.has(feature) && feature !== "ownApiChat";
  const allowed = signedIn && Boolean(me?.isAdmin || me?.isManager || me?.isCounsellor || has);
  // Whether a plan without it sees a preview or nothing: from the account, or the public setting.
  // Asked at once, beside the sign-in check, so a hidden page leaves the menus as early as possible.
  const open = useQuery({ queryKey: ["feature-modes"], queryFn: () => api<Record<string, "preview" | "hide">>("/billing/feature-modes"), staleTime: 60 * 1000 });
  const mode = (me?.featureModes?.[feature] ?? open.data?.[feature]) ?? "preview";
  return { allowed, signedIn, ready: !loading, hidden: !loading && !allowed && mode === "hide" };
}

/** A small card in place of a feature the plan lacks, when it is set to show a preview. */
export function PaidNote({ name, note, className }: { name: string; note?: string; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 ${className ?? ""}`}>
      <div className="flex min-w-0 items-start gap-3">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><Lock className="size-4" /></span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{name} comes with a higher plan</p>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{note ?? "Upgrade to use it."}</p>
        </div>
      </div>
      <ButtonLink href="/pricing" size="sm"><Sparkles className="size-4" /> See plans</ButtonLink>
    </div>
  );
}

/** Runs `go` when the plan allows it; otherwise says what is needed and where to get it. */
export function useHelpAction(feature: HelpFeature | BaseFeature, what: string) {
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
  const { allowed, signedIn, ready, hidden } = useHelp(feature);
  if (!ready) return <div className="min-h-[70dvh]" />;
  if (allowed) return <>{children}</>;
  if (hidden) {
    return (
      <section className="page-shell grid min-h-[60dvh] place-items-center py-16 text-center">
        <div>
          <h1 className="heading-page">This page is not available</h1>
          <p className="lede mx-auto mt-3 max-w-md">It is not part of your plan.</p>
          <Link href="/find" className="mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">Find scholarships</Link>
        </div>
      </section>
    );
  }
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

/** The pages to leave out of menus, because this person's plan lacks them and they are set to hide. */
export function useHiddenPaths() {
  const counsellors = useHelp("counsellors").hidden;
  const admission = useHelp("admissionHelp").hidden;
  const practice = useHelp("practice").hidden;
  const shortlist = useHelp("shortlist").hidden;
  const out = new Set<string>();
  if (counsellors) out.add("/counsellors");
  if (admission) out.add("/admission-help");
  if (practice) out.add("/guidance/essays-and-interviews");
  if (shortlist) out.add("/universities");
  return out;
}

/** Leaves out a link to a page that is hidden for this person. For lists drawn on the server. */
export function UnlessHidden({ href, children }: { href: string; children: ReactNode }) {
  return useHiddenPaths().has(href) ? null : <>{children}</>;
}
