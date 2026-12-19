"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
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
      toast.success(res.message || "You're subscribed. Watch your inbox.");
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
    <div className={cn(!wide && "rounded-xl border border-border bg-card p-6", wide && "grid items-center gap-8 md:grid-cols-2 md:gap-16", className)}>
      <div>
        <h2 className={wide ? "heading-section" : "text-base font-semibold"}>New scholarships, once a week</h2>
        <p className={cn("mt-2 leading-relaxed text-muted-foreground", wide ? "text-[15px]" : "text-sm")}>
          New awards and the deadlines coming up, by email. Free, and you can unsubscribe whenever you like.
        </p>
      </div>

      {done ? (
        <p role="status" className={cn("flex items-center gap-2 text-sm font-semibold text-emerald", !wide && "mt-5")}>
          <CheckCircle2 className="size-5" /> You&apos;re subscribed. Watch your inbox.
        </p>
      ) : (
        <form onSubmit={subscribe} className={cn("flex gap-2.5", wide ? "flex-col sm:flex-row" : "mt-5 flex-col")}>
          <Input
            type="email"
            required
            autoComplete="email"
            aria-label="Email address"
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={wide ? "h-12 text-base" : "h-11"}
          />
          <Button type="submit" disabled={busy} size={wide ? "lg" : "md"} className={wide ? "" : "h-11 w-full"}>
            {busy ? "Subscribing…" : "Subscribe"}
          </Button>
        </form>
      )}
    </div>
  );
}
