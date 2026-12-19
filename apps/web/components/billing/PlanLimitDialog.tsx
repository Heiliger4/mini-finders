"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export const PLAN_LIMIT_EVENT = "app:plan-limit";

/** Opens the upgrade screen. Called by the API client and the chat widget. */
export function showPlanLimit(message: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PLAN_LIMIT_EVENT, { detail: { message } }));
}

// Shown when a free (or lower) plan runs out: saved scholarships, tracked applications,
// professor contacts or AI chats. Pricing is not in the menu; this is how people reach it.
export function PlanLimitDialog() {
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const onLimit = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      setMessage(detail?.message || "You've reached the limit of your current plan.");
    };
    window.addEventListener(PLAN_LIMIT_EVENT, onLimit);
    return () => window.removeEventListener(PLAN_LIMIT_EVENT, onLimit);
  }, []);

  const close = () => setMessage(null);

  return (
    <Dialog open={message !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="space-y-5 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-primary-border bg-primary-soft text-primary">
          <Sparkles className="size-6" />
        </div>
        <DialogHeader>
          <DialogTitle>You&apos;ve reached your plan&apos;s limit</DialogTitle>
          <p className="text-sm text-muted-foreground">{message}</p>
        </DialogHeader>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <Button variant="outline" onClick={close}>
            Not now
          </Button>
          <Button
            onClick={() => {
              close();
              router.push("/pricing");
            }}
          >
            See plans
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
