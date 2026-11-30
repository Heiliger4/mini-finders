"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import { usePathname } from "@/lib/navigation";

const STORAGE_KEY = "finders-newsletter";
const SNOOZE_DAYS = 7;
const DELAY_MS = 25_000;
const SCROLL_SHARE = 0.5;
// Pages where a popup would get in the way of what the visitor came to do.
const SKIP_PREFIXES = ["/dashboard", "/auth", "/pricing"];

type Saved = { state: "subscribed" } | { state: "dismissed"; at: number };

function read(): Saved | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function write(value: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* private mode: the popup may show again, which is fine */
  }
}

/** Remembers a subscription made anywhere on the site, so the popup stops asking. */
export function markNewsletterSubscribed() {
  write({ state: "subscribed" });
}

function shouldAsk() {
  const saved = read();
  if (!saved) return true;
  if (saved.state === "subscribed") return false;
  return Date.now() - saved.at > SNOOZE_DAYS * 24 * 60 * 60 * 1000;
}

// Asks visitors for their email once they have shown interest: after 25 seconds on the
// site or after scrolling halfway down a page. Closing it snoozes it for a week;
// subscribing stops it for good. Signed-in users are never asked.
export function NewsletterPopup() {
  const { me } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const skipPage = SKIP_PREFIXES.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (me || skipPage || open || !shouldAsk()) return;
    const show = () => {
      if (shouldAsk()) setOpen(true);
    };
    const timer = window.setTimeout(show, DELAY_MS);
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max >= SCROLL_SHARE) show();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [me, skipPage, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function dismiss() {
    write({ state: "dismissed", at: Date.now() });
    setOpen(false);
  }

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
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
      setOpen(false);
      toast.success(res.message || "You're in! Scholarship alerts are on their way.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (/already subscribed/i.test(message)) {
        markNewsletterSubscribed();
        setOpen(false);
        toast.success("You're already on the list.");
      } else {
        toast.error(message || "Could not subscribe. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && dismiss()}>
      <DialogContent className="mx-auto max-w-md p-7 sm:p-8">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-192.png" alt="" width={36} height={36} className="size-9 rounded-xl" />
          <span className="font-display text-lg font-extrabold">Finders</span>
        </div>
        <h2 className="mt-5 font-display text-xl font-extrabold tracking-tight sm:text-2xl">
          Never miss a scholarship deadline!
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Get fully funded scholarships, fellowships and opportunities delivered to your inbox, free.
        </p>
        <form onSubmit={subscribe} className="mt-5 space-y-3">
          <Input
            type="email"
            required
            autoFocus
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11"
          />
          <Button type="submit" disabled={busy} className="h-11 w-full">
            {busy ? "Subscribing…" : "Get Free Scholarship Alerts"}
          </Button>
        </form>
        <p className="mt-3 text-center text-xs text-muted-foreground">No spam. Unsubscribe anytime.</p>
      </DialogContent>
    </Dialog>
  );
}
