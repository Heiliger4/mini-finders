"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "@/lib/navigation";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { ButtonLink } from "@/components/ui/button-link";
import { useAuth } from "@/components/providers/auth-provider";

export default function PricingSuccessPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm text-muted-foreground">Confirming payment…</div>}>
      <SuccessInner />
    </Suspense>
  );
}

function SuccessInner() {
  const sp = useSearchParams();
  const { refresh } = useAuth();
  const [status, setStatus] = useState<"loading" | "ok" | "pending">("loading");
  const provider = sp.get("provider");
  const checkoutId = sp.get("checkout_id");
  const txRef = sp.get("tx_ref") || sp.get("trx_ref");

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        if (provider === "polar" && checkoutId) {
          const res = await api<{ ok: boolean }>(`/billing/polar/confirm?checkout_id=${encodeURIComponent(checkoutId)}`);
          if (!cancelled) setStatus(res.ok ? "ok" : "pending");
        } else if (txRef) {
          await api(`/billing/chapa/verify/${encodeURIComponent(txRef)}`);
          if (!cancelled) setStatus("ok");
        } else {
          if (!cancelled) setStatus("pending");
        }
        await refresh();
      } catch {
        if (!cancelled) setStatus("pending");
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [provider, checkoutId, txRef, refresh]);

  return (
    <div className="page-shell grid place-items-center py-24 text-center">
      {status === "loading" ? (
        <Loader2 className="size-10 animate-spin text-primary" />
      ) : (
        status === "ok" ? <CheckCircle2 className="size-12 text-emerald" /> : <Clock className="size-12 text-amber" />
      )}
      <h1 className="mt-4 heading-page">
        {status === "ok" ? "You're subscribed" : status === "loading" ? "Confirming payment" : "We are confirming your payment"}
      </h1>
      <p className="lede mt-4 max-w-lg text-muted-foreground">
        {status === "ok"
          ? "Your plan features are active. The advisor, saves, and tracker now use your new limits."
          : "This can take a minute. Your plan updates on its own once the payment provider confirms. If it does not, contact us with your receipt."}
      </p>
      <div className="mt-8 flex gap-3">
        <ButtonLink href="/dashboard">Go to dashboard</ButtonLink>
        <ButtonLink href="/find" variant="outline">Browse scholarships</ButtonLink>
      </div>
    </div>
  );
}
