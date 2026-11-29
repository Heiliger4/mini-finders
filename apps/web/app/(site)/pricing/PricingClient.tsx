"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CreditCard, Globe2, Loader2, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { FREE_PLAN, PLANS, type PlanId } from "@finders/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { PlanCompareTable } from "@/components/billing/PlanCompareTable";
import { FaqAccordion } from "@/components/ui/faq-accordion";

const FAQS = [
  {
    q: "Do I need a paid plan to browse scholarships?",
    a: "No. The live catalogue, filters, guides, creators, and official apply links stay free. You can open any listing, share it, and start a small shortlist without paying. A plan only raises workspace limits: how many advisor chats you get per day, how many scholarships you can save, how many applications you can track, and extras like resume-aware help.",
  },
  {
    q: "What does a paid plan actually buy?",
    a: "You are paying for workspace capacity, not for the listings themselves. Basic raises daily chats, saves, and the tracker, and unlocks AI-written articles. Pro adds resume-aware advisor help, cover images, and a much larger tracker. Premium removes those caps and puts you first in generation queues. Apply links are never locked behind a paywall.",
  },
  {
    q: "What is the difference between Polar and Chapa?",
    a: "Polar is card checkout for international cards. Chapa is for Ethiopian payments in ETB. Both unlock the same plan. Pick the rail that matches how you pay. Your features do not change based on the processor.",
  },
  {
    q: "Can I stay on Free forever?",
    a: "Yes. Free stays available with 15 advisor chats a day, 8 saved scholarships, 5 tracked applications, and 3 professor contacts. Upgrade when you are applying in volume and those caps get in the way. You can keep browsing the catalogue on Free even after you try a paid plan.",
  },
  {
    q: "Are listings affiliated with universities or sponsors?",
    a: "Finders is a discovery layer. We are not a university, embassy, or scholarship sponsor. Always confirm eligibility, deadlines, and fees on the official site before you send documents or money. If a listing looks off, skip it and tell us from the contact page.",
  },
  {
    q: "How do cancelling and switching plans work?",
    a: "Stay on your current plan until the period ends, then drop back to Free. Switching between Polar and Chapa is just choosing a different checkout the next time you pay. We do not keep a card on file on the Finders side. Refunds follow the processor you used.",
  },
  {
    q: "Do I need an account before I pay?",
    a: "You can browse without one. Create a free account to save listings, track applications, follow creators, and use the advisor. Checkout is tied to that account so the new limits show up in your dashboard right after payment.",
  },
];

export function PricingClient() {
  const { me } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [current, setCurrent] = useState<PlanId | undefined>(undefined);

  const { data: fetchedPlans } = useQuery({
    queryKey: ["public-plans"],
    queryFn: () =>
      api<
        Array<{
          id: PlanId;
          name: string;
          tagline: string;
          usd: number;
          etb: number;
          features: string[];
          popular?: boolean;
        }>
      >("/billing/plans"),
  });

  const freePlanMeta = fetchedPlans?.find((p) => p.id === "free") ?? FREE_PLAN;
  const paidPlans = (fetchedPlans ?? PLANS).filter((p): p is typeof PLANS[number] & { popular?: boolean } => p.id !== "free");
  const popularPlanId = fetchedPlans?.find((p) => p.popular)?.id ?? "pro";

  useEffect(() => {
    if (me?.isAdmin) {
      setCurrent(undefined);
      return;
    }
    setCurrent(me?.plan ?? "free");
  }, [me?.isAdmin, me?.plan]);

  async function checkout(plan: Exclude<PlanId, "free">, provider: "polar" | "chapa") {
    if (me?.isAdmin) {
      toast.error("Admins configure plans. They do not hold a subscription.");
      return;
    }
    if (!me) {
      router.push("/auth");
      return;
    }
    setBusy(`${provider}-${plan}`);
    try {
      const { url } = await api<{ url: string }>(`/billing/${provider}/checkout`, {
        method: "POST",
        body: JSON.stringify({ plan }),
      });
      window.location.href = url;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Checkout failed");
      setBusy(null);
    }
  }

  return (
    <div className="relative overflow-hidden pb-24">
      {/* Background Orbs */}
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-full -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent opacity-50 blur-3xl" />

      <div className="page-shell pt-24 md:pt-32 pb-14">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-primary shadow-sm backdrop-blur-md">
            <Sparkles className="size-3.5" /> Simple plans, real tools
          </p>
          <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight md:text-6xl md:leading-[1.1]">
            Invest in the applications that matter
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Browse for free. Upgrade when you need a bigger shortlist, more advisor time, and a tracker that keeps every deadline, essay, and interview in one place. Card via Polar. Local ETB via Chapa.
          </p>
        </div>

        <div className="compare-rail mt-12 grid gap-6 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, t: "Official links", d: "Every card points at the sponsor site." },
            { icon: CreditCard, t: "Two checkout rails", d: "International cards or Chapa ETB." },
            { icon: Globe2, t: "Built for applicants", d: "Saves, tracker, and an AI that cites listings." },
          ].map((item) => (
            <div key={item.t} className="group overflow-hidden rounded-[2rem] border border-border/50 bg-card/60 p-6 text-center shadow-sm backdrop-blur-md transition-all duration-300 hover:border-primary/40 hover:shadow-lg">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                <item.icon className="size-5" />
              </div>
              <p className="mt-4 font-display text-lg font-bold">{item.t}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.d}</p>
            </div>
          ))}
        </div>

        <div className="compare-rail mt-16 grid items-stretch gap-6 lg:grid-cols-4">
          <PlanCard
            name={freePlanMeta.name}
            price={`$${freePlanMeta.usd}`}
            sub="Always available"
            tagline={freePlanMeta.tagline}
            features={freePlanMeta.features}
            highlight={current === "free"}
            cta={
              <Link href={me ? "/dashboard" : "/auth"}>
                <Button variant="muted" className="w-full h-12 rounded-full font-bold transition-transform active:scale-95">
                  {me ? "Your workspace" : "Create account"}
                </Button>
              </Link>
            }
          />
          {paidPlans.map((p) => (
            <PlanCard
              key={p.id}
              name={p.name}
              price={`$${p.usd}`}
              sub={`${p.etb.toLocaleString("en-US")} ETB / mo`}
              tagline={p.tagline}
              features={p.features}
              featured={p.id === popularPlanId}
              highlight={current === p.id}
              cta={
                current === p.id ? (
                  <Button variant="muted" className="w-full h-12 rounded-full font-bold" disabled>
                    Current plan
                  </Button>
                ) : (
                  <div className="grid gap-3">
                    <Button disabled={Boolean(busy)} onClick={() => void checkout(p.id, "polar")} className="h-12 rounded-full font-bold shadow-md shadow-primary/20 transition-transform active:scale-95">
                      {busy === `polar-${p.id}` ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                      Pay with card
                    </Button>
                    <Button variant="outline" disabled={Boolean(busy)} onClick={() => void checkout(p.id, "chapa")} className="h-12 rounded-full bg-card/50 font-bold backdrop-blur transition-transform active:scale-95">
                      {busy === `chapa-${p.id}` ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                      Pay with Chapa
                    </Button>
                  </div>
                )
              }
            />
          ))}
        </div>

        <div className="mt-20">
          <PlanCompareTable current={current} />
        </div>

        <div className="compare-rail mt-20 grid gap-6 md:grid-cols-3">
          {[
            { icon: Wallet, t: "Start free", d: "Save a shortlist and track a handful of applications before you spend anything.", color: "text-primary", bg: "bg-primary/10", border: "hover:border-primary/40" },
            { icon: Sparkles, t: "Advisor that cites listings", d: "Ask in plain language. Answers point back to real scholarships in the catalogue.", color: "text-primary", bg: "bg-primary/10", border: "hover:border-primary/40" },
            { icon: ShieldCheck, t: "You stay in control", d: "Upgrade, keep Free, or switch rails. We do not hide apply links behind a paywall.", color: "text-primary", bg: "bg-primary/10", border: "hover:border-primary/40" },
          ].map((item) => (
            <div key={item.t} className={`group rounded-[2rem] border border-border/50 bg-muted/20 p-8 shadow-sm transition-all duration-300 ${item.border}`}>
              <div className={`flex size-12 items-center justify-center rounded-full ${item.bg} ${item.color} transition-transform duration-300 group-hover:-translate-y-1`}>
                <item.icon className="size-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-bold">{item.t}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.d}</p>
            </div>
          ))}
        </div>

        <section className="mt-24">
          <FaqAccordion title="Questions" items={FAQS} />
        </section>
      </div>
    </div>
  );
}

function PlanCard({
  name,
  price,
  sub,
  tagline,
  features,
  cta,
  featured,
  highlight,
}: {
  name: string;
  price: string;
  sub: string;
  tagline?: string;
  features: string[];
  cta: React.ReactNode;
  featured?: boolean;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "group relative flex flex-col rounded-[2.5rem] border p-8 shadow-sm transition-all duration-500 hover:-translate-y-1.5",
        featured
          ? "border-primary/50 bg-gradient-to-b from-primary/15 via-card to-card shadow-2xl shadow-primary/20 ring-1 ring-primary/50 hover:shadow-primary/30"
          : highlight
            ? "border-primary/45 bg-card hover:border-primary/60 hover:shadow-xl"
            : "border-border/50 bg-card hover:border-primary/30 hover:shadow-xl",
      )}
    >
      {featured ? (
        <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-primary/20 bg-primary px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-widest text-primary-foreground shadow-lg">
          Most popular
        </span>
      ) : null}
      <p className="font-display text-2xl font-bold">{name}</p>
      {tagline ? <p className="mt-1.5 text-sm text-muted-foreground">{tagline}</p> : null}
      <p className="mt-6 font-display text-4xl font-extrabold tracking-tight">
        {price}
        <span className="text-sm font-medium text-muted-foreground">/mo</span>
      </p>
      <p className="mt-1 text-sm font-medium text-muted-foreground">{sub}</p>
      
      <div className="my-6 h-px w-full bg-border/50" />
      
      <ul className="flex-1 space-y-3.5 text-sm">
        {features.map((f) => (
          <li key={f} className="flex gap-3 text-muted-foreground">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" /> 
            <span className="leading-relaxed">{f}</span>
          </li>
        ))}
      </ul>
      <div className="mt-8">{cta}</div>
    </div>
  );
}
