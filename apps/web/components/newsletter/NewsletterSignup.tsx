"use client";

import { useState } from "react";
import { BellRing, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { markNewsletterSubscribed } from "./NewsletterPopup";

/** Subscribe form state shared by the inline card (About, Contact). */
export function useNewsletterSubscribe() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function subscribe(e?: React.FormEvent) {
    e?.preventDefault();
    const value = email.trim().toLowerCase();
    if (!value.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ ok: boolean; message?: string }>("/newsletter/subscribe", {
        method: "POST",
        body: JSON.stringify({ email: value }),
      });
      markNewsletterSubscribed();
      setDone(true);
      toast.success(res.message || "You're in! Scholarship alerts are on their way.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (/already subscribed/i.test(message)) {
        markNewsletterSubscribed();
        setDone(true);
        toast.success("You're already on the list.");
      } else {
        toast.error(message || "Could not subscribe. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return { email, setEmail, busy, done, subscribe };
}

// "Never miss a scholarship deadline" signup, the same offer as the popup, placed in a page.
// `layout="wide"` puts the text and form side by side (About); "stacked" fits a sidebar (Contact).
export function NewsletterSignup({ layout = "stacked", className }: { layout?: "wide" | "stacked"; className?: string }) {
  const { email, setEmail, busy, done, subscribe } = useNewsletterSubscribe();
  const wide = layout === "wide";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-background shadow-sm",
        wide ? "p-8 md:p-12" : "p-8",
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/15 blur-[70px]" />
      <div className={cn("relative z-10", wide && "grid items-center gap-8 md:grid-cols-[1fr_minmax(0,420px)]")}>
        <div>
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BellRing className="size-6" />
          </span>
          <h2 className={cn("mt-5 font-display font-extrabold tracking-tight", wide ? "text-2xl md:text-3xl" : "text-lg")}>
            Never miss a scholarship deadline!
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Get fully funded scholarships, fellowships and opportunities delivered to your inbox, free.
          </p>
        </div>

        {done ? (
          <p className={cn("flex items-center gap-2 text-sm font-semibold text-primary", !wide && "mt-5")}>
            <CheckCircle2 className="size-5" /> You&apos;re subscribed. Watch your inbox.
          </p>
        ) : (
          <form onSubmit={subscribe} className={cn("space-y-3", !wide && "mt-5")}>
            <Input
              type="email"
              required
              autoComplete="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 bg-background"
            />
            <Button type="submit" disabled={busy} className="h-11 w-full font-bold">
              {busy ? "Subscribing…" : "Get Free Scholarship Alerts"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">No spam. Unsubscribe anytime.</p>
          </form>
        )}
      </div>
    </div>
  );
}
