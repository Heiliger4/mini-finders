"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, CreditCard, Loader2, Sparkles, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { PLAN_FEATURES, PLANS, FREE_PLAN, type PlanId } from "@finders/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import { PlanCompareTable } from "@/components/billing/PlanCompareTable";

export function BillingSection() {
  const { me } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);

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
        }>
      >("/billing/plans"),
  });

  const freePlanMeta = fetchedPlans?.find((p) => p.id === "free") ?? FREE_PLAN;
  const paidPlans = (fetchedPlans ?? PLANS).filter((p): p is typeof PLANS[number] => p.id !== "free");

  if (me?.isAdmin) {
    return (
      <div className="dash-panel p-6">
        <p className="font-display text-xl font-bold">Admins do not hold a plan</p>
        <p className="mt-2 text-sm text-muted-foreground">
          You configure entitlements on Plan features and assign plans on Users & roles.
        </p>
      </div>
    );
  }
  const plan = me?.plan ?? "free";
  const sub = me?.subscription;

  async function checkout(next: Exclude<PlanId, "free">, provider: "polar" | "chapa") {
    setBusy(`${provider}-${next}`);
    try {
      const { url } = await api<{ url: string }>(`/billing/${provider}/checkout`, {
        method: "POST",
        body: JSON.stringify({ plan: next }),
      });
      window.location.href = url;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Checkout failed");
      setBusy(null);
    }
  }

  return (
    <div className="compare-rail space-y-8">
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Current plan</p>
            <p className="font-display text-2xl font-bold capitalize">{plan}</p>
            {sub?.current_period_end && (
              <p className="text-sm text-muted-foreground">
                Renews {new Date(sub.current_period_end).toLocaleDateString()} · {sub.provider}
              </p>
            )}
          </div>
          <Badge tone="primary">{me?.features?.chatPerDay ?? 15} chats / day</Badge>
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-muted/60 p-3">
            <dt className="text-muted-foreground">Saved cap</dt>
            <dd className="font-semibold">{me?.features?.saveLimit ?? PLAN_FEATURES.free.saveLimit}</dd>
          </div>
          <div className="rounded-xl bg-muted/60 p-3">
            <dt className="text-muted-foreground">Tracker cap</dt>
            <dd className="font-semibold">{me?.features?.trackerLimit ?? PLAN_FEATURES.free.trackerLimit}</dd>
          </div>
          <div className="rounded-xl bg-muted/60 p-3">
            <dt className="text-muted-foreground">AI extras</dt>
            <dd className="font-semibold">
              {me?.features?.aiArticles ? "Articles" : "No"}
              {me?.features?.aiImages ? " · Images" : ""}
              {me?.features?.resumeChat ? " · Resume" : ""}
              {me?.features?.ownApiChat ? " · Own key" : ""}
            </dd>
          </div>
        </dl>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <div className={`relative overflow-hidden rounded-[1.75rem] border p-6 shadow-sm ${plan === "free" ? "border-primary bg-gradient-to-b from-primary/10 via-card to-card ring-1 ring-primary/20" : "border-border bg-card"}`}>
          <p className="font-display text-lg font-bold">{freePlanMeta.name}</p>
          <p className="text-sm text-muted-foreground">{freePlanMeta.tagline}</p>
          <p className="mt-3 font-display text-2xl font-extrabold">
            ${freePlanMeta.usd}<span className="text-sm font-medium text-muted-foreground">/mo</span>
          </p>
          <p className="text-sm text-muted-foreground">Included with every account</p>
          <ul className="mt-4 space-y-2 text-sm">
            {freePlanMeta.features.map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-primary" /> {f}
              </li>
            ))}
          </ul>
          {plan === "free" ? (
            <Button variant="muted" className="mt-5 w-full" disabled>
              Current plan
            </Button>
          ) : (
            <Button variant="outline" className="mt-5 w-full" disabled>
              Always available
            </Button>
          )}
        </div>
        {paidPlans.map((p) => (
          <div
            key={p.id}
            className={`relative overflow-hidden rounded-[1.75rem] border p-6 shadow-sm ${plan === p.id ? "border-primary bg-gradient-to-b from-primary/10 via-card to-card ring-1 ring-primary/20" : "border-border bg-card"}`}
          >
            <p className="font-display text-lg font-bold">{p.name}</p>
            <p className="text-sm text-muted-foreground">{p.tagline}</p>
            <p className="mt-3 font-display text-2xl font-extrabold">${p.usd}<span className="text-sm font-medium text-muted-foreground">/mo</span></p>
            <p className="text-sm text-muted-foreground">or {p.etb.toLocaleString()} ETB via Chapa</p>
            <ul className="mt-4 space-y-2 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" /> {f}
                </li>
              ))}
            </ul>
            {plan === p.id ? (
              <Button variant="muted" className="mt-5 w-full" disabled>
                Current plan
              </Button>
            ) : (
              <div className="mt-5 grid gap-2">
                <Button disabled={Boolean(busy)} onClick={() => void checkout(p.id, "polar")}>
                  {busy === `polar-${p.id}` ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />}
                  Card · Polar
                </Button>
                <Button variant="outline" disabled={Boolean(busy)} onClick={() => void checkout(p.id, "chapa")}>
                  {busy === `chapa-${p.id}` ? <Loader2 className="size-4 animate-spin" /> : <Wallet className="size-4" />}
                  Chapa · ETB
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
      <PlanCompareTable current={plan} />
      <p className="text-center text-sm text-muted-foreground">
        Compare every feature on the{" "}
        <Link href="/pricing" className="font-semibold text-primary">
          pricing page
        </Link>
        . <Sparkles className="inline size-3.5" /> Staff roles keep full access.
      </p>
    </div>
  );
}
