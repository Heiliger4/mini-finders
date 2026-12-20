"use client";

import { useRouter } from "next/navigation";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { FREE_PLAN, PLANS, type PlanId } from "@finders/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Badge } from "@/components/ui/card";
import { PageHeader, SectionHeading } from "@/components/layout/PageHeader";
import { cn } from "@/lib/cn";
import { PlanCompareTable } from "@/components/billing/PlanCompareTable";
import { FaqAccordion } from "@/components/ui/faq-accordion";

const FAQS = [
  {
    q: "Do I need a paid plan to browse scholarships?",
    a: "No. The live catalogue, filters, guides, counsellors, and official apply links stay free. You can open any listing, share it, and start a small shortlist without paying. A plan only raises workspace limits: how many advisor chats you get per day, how many scholarships you can save, how many applications you can track, and extras like resume-aware help.",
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
    a: "You can browse without one. Create a free account to save listings, track applications, follow counsellors, and use the advisor. Checkout is tied to that account so the new limits show up in your dashboard right after payment.",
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
    <div>
      <PageHeader
        title="Plans for the season you are applying"
        description="Browsing and official apply links are free for everyone. A plan gives you a larger shortlist, a bigger tracker, and more time with the advisor."
      />

      <div className="page-shell py-12 md:py-16">
        <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-4">
          <PlanCard
            name={freePlanMeta.name}
            price={`$${freePlanMeta.usd}`}
            sub="No card needed"
            tagline={freePlanMeta.tagline}
            features={freePlanMeta.features}
            current={current === "free" && Boolean(me)}
            cta={
              <ButtonLink href={me ? "/dashboard" : "/auth?mode=signup"} variant="outline" size="lg" className="w-full">
                {me ? "Open dashboard" : "Create free account"}
              </ButtonLink>
            }
          />
          {paidPlans.map((p) => (
            <PlanCard
              key={p.id}
              name={p.name}
              price={`$${p.usd}`}
              sub={`or ${p.etb.toLocaleString("en-US")} ETB per month`}
              tagline={p.tagline}
              features={p.features}
              featured={p.id === popularPlanId}
              current={current === p.id}
              cta={
                current === p.id ? (
                  <Button variant="muted" size="lg" className="w-full" disabled>
                    Your current plan
                  </Button>
                ) : (
                  <div className="grid gap-2.5">
                    <Button
                      size="lg"
                      variant={p.id === popularPlanId ? "primary" : "outline"}
                      disabled={Boolean(busy)}
                      onClick={() => void checkout(p.id, "polar")}
                    >
                      {busy === `polar-${p.id}` ? <Loader2 className="size-4 animate-spin" /> : null}
                      Pay by card
                    </Button>
                    <Button variant="ghost" disabled={Boolean(busy)} onClick={() => void checkout(p.id, "chapa")}>
                      {busy === `chapa-${p.id}` ? <Loader2 className="size-4 animate-spin" /> : null}
                      Pay in ETB with Chapa
                    </Button>
                  </div>
                )
              }
            />
          ))}
        </div>

        <p className="mt-8 flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <span>
            Payments are handled by Polar (international cards) and Chapa (Ethiopian birr). Finders does not store your card. A plan buys
            workspace tools; it never buys a scholarship.
          </span>
        </p>

        <section className="mt-20 md:mt-24">
          <SectionHeading title="Compare plans" description="Limits apply per account." />
          <PlanCompareTable current={me ? current : undefined} />
        </section>

        <section className="mt-20 md:mt-24">
          <FaqAccordion title="Billing questions" items={FAQS} />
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
  current,
}: {
  name: string;
  price: string;
  sub: string;
  tagline?: string;
  features: string[];
  cta: React.ReactNode;
  featured?: boolean;
  current?: boolean;
}) {
  return (
    <section
      aria-label={`${name} plan`}
      className={cn("flex flex-col rounded-xl border bg-card p-6", featured ? "border-primary shadow-xl ring-1 ring-primary" : "border-border")}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{name}</h2>
        {current ? <Badge>Current</Badge> : featured ? <Badge tone="primary">Most popular</Badge> : null}
      </div>
      {tagline ? <p className="mt-1 text-sm text-muted-foreground">{tagline}</p> : null}
      <p className="mt-6 flex items-baseline gap-1.5">
        <span className="font-serif text-[2.75rem] font-medium leading-none tracking-tight">{price}</span>
        <span className="text-sm text-muted-foreground">per month</span>
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{sub}</p>
      <div className="mt-6">{cta}</div>
      <ul className="mt-7 flex-1 space-y-3 border-t border-border pt-6 text-sm">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" />
            <span className="leading-relaxed">{f}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
