"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import { usePathname } from "@/lib/navigation";

const STORAGE_KEY = "finders-newsletter";
const DISMISS_KEY = "finders-newsletter-dismissed";
const DELAY_MS = 15_000;
const SCROLL_SHARE = 0.5;
// Pages where it would get in the way, cover the apply bar, or repeat a form already there.
const SKIP_PREFIXES = ["/dashboard", "/auth", "/pricing", "/contact", "/about", "/scholarship/"];

/** Remembers a subscription made anywhere on the site, so the popup stops asking. */
export function markNewsletterSubscribed() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: "subscribed" }));
  } catch {
    /* private mode */
  }
}

function isSubscribed() {
  try {
    return localStorage.getItem(STORAGE_KEY)?.includes('"subscribed"') ?? false;
  } catch {
    return false;
  }
}

// Closing the popup hides it for the rest of this visit (this browser tab session).
// The next visit asks again.
function dismissedThisVisit() {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function shouldAsk() {
  return !isSubscribed() && !dismissedThisVisit();
}

// Asks visitors for their email once they have shown interest: after 15 seconds on the
// site or after scrolling halfway down a page. It comes back on every new visit until
// they subscribe; closing it only hides it for the current visit. Signed-in users are
// never asked.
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
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* private mode */
    }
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
      toast.success(res.message || "You're subscribed. Watch your inbox.");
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

  if (!open) return null;

  // A corner card, not a modal: it never covers what the visitor is reading, takes no
  // focus, and leaves the page usable while it is up.
  return (
    <aside
      aria-label="Newsletter"
      className="fixed inset-x-3 bottom-3 z-40 rounded-xl border border-border bg-card p-5 shadow-2xl sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[380px] sm:p-6"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Close"
        className="absolute right-2.5 top-2.5 grid size-9 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <X className="size-4" />
      </button>
      <h2 className="pr-8 font-serif text-xl font-medium leading-snug tracking-tight">New scholarships, once a week</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        New awards and upcoming deadlines by email. Free, and easy to leave.
      </p>
      <form onSubmit={subscribe} className="mt-4 flex gap-2">
        <Input
          type="email"
          required
          autoComplete="email"
          aria-label="Email address"
          placeholder="you@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-10 min-w-0 flex-1"
        />
        <Button type="submit" disabled={busy}>
          {busy ? "Sending…" : "Subscribe"}
        </Button>
      </form>
    </aside>
  );
}
