"use client";

import { useState } from "react";
import { Bookmark, Bot, Briefcase, Check, CreditCard, Loader2, Sparkles, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { PLAN_FEATURES, PLANS, FREE_PLAN, type PlanId } from "@finders/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Band } from "@/components/dashboard/kit";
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

  const saved = useQuery({ queryKey: ["saved"], queryFn: () => api<unknown[]>("/saved"), enabled: Boolean(me) && !me?.isAdmin });
  const tracker = useQuery({ queryKey: ["tracker"], queryFn: () => api<unknown[]>("/tracker"), enabled: Boolean(me) && !me?.isAdmin });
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
  const f = me?.features;
  const most = (n: number) => (n >= 10_000 ? "No limit" : String(n));
  const used = (n: number | undefined, of: number) => (n === undefined ? undefined : of >= 10_000 ? `${n}, no limit` : `${n} of ${of}`);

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
    <div className="compare-rail space-y-4">
      <Band
        title={<>You are on {(fetchedPlans ?? []).find((x) => x.id === plan)?.name ?? <span className="capitalize">{plan}</span>}</>}
        note={sub?.current_period_end ? `Until ${new Date(sub.current_period_end).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. You can move to another plan below.` : "You can move to another plan below, at any time."}
        facts={[
          { icon: Bot, label: "Questions a day", value: most(f?.chatPerDay ?? 15) },
          { icon: Bookmark, label: "Saved scholarships", value: used(saved.data?.length, f?.saveLimit ?? PLAN_FEATURES.free.saveLimit) },
          { icon: Briefcase, label: "Applications", value: used(tracker.data?.length, f?.trackerLimit ?? PLAN_FEATURES.free.trackerLimit) },
          { icon: Sparkles, label: "AI extras", value: [f?.aiArticles && "Articles", f?.aiImages && "images", f?.resumeChat && "CV chat"].filter(Boolean).join(", ") || "None", on: Boolean(f?.aiArticles || f?.aiImages || f?.resumeChat) },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <div className={`relative overflow-hidden rounded-2xl border p-6 shadow-sm ${plan === "free" ? "border-primary bg-card ring-1 ring-primary" : "border-border bg-card"}`}>
          <p className="text-base font-semibold">{freePlanMeta.name}</p>
          <p className="text-sm text-muted-foreground">{freePlanMeta.tagline}</p>
          <p className="mt-3 text-2xl font-semibold tracking-[-0.02em]">
            ${freePlanMeta.usd}<span className="text-sm font-medium text-muted-foreground"> a month</span>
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
            className={`relative overflow-hidden rounded-2xl border p-6 shadow-sm ${plan === p.id ? "border-primary bg-card ring-1 ring-primary" : "border-border bg-card"}`}
          >
            <p className="text-base font-semibold">{p.name}</p>
            <p className="text-sm text-muted-foreground">{p.tagline}</p>
            <p className="mt-3 text-2xl font-semibold tracking-[-0.02em]">${p.usd}<span className="text-sm font-medium text-muted-foreground"> a month</span></p>
            <p className="text-sm text-muted-foreground">or {p.etb.toLocaleString()} ETB with Chapa</p>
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
                  Pay by card
                </Button>
                <Button variant="outline" disabled={Boolean(busy)} onClick={() => void checkout(p.id, "chapa")}>
                  {busy === `chapa-${p.id}` ? <Loader2 className="size-4 animate-spin" /> : <Wallet className="size-4" />}
                  Pay in ETB with Chapa
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
      <PlanCompareTable current={plan} />
    </div>
  );
}
