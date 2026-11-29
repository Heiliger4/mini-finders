"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "@/lib/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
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
        <CheckCircle2 className="size-12 text-emerald" />
      )}
      <h1 className="mt-4 font-display text-3xl font-bold">
        {status === "ok" ? "You're subscribed" : status === "loading" ? "Confirming payment" : "Payment received"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {status === "ok"
          ? "Your plan features are active. The advisor, saves, and tracker now use your new limits."
          : "If features do not update in a few seconds, refresh the dashboard. Webhooks may still be catching up."}
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/dashboard">
          <Button>Go to dashboard</Button>
        </Link>
        <Link href="/find">
          <Button variant="outline">Find scholarships</Button>
        </Link>
      </div>
    </div>
  );
}
