"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { toast } from "sonner";
import { UnpluggedScene } from "@/components/errors/scenes";
import { Button } from "@/components/ui/button";

/**
 * When the internet drops: a full page saying so, over whatever the person had open. They can
 * close it to keep reading, and it goes away by itself when the connection returns. Opening a
 * page while offline is handled by public/sw.js, which shows public/offline.html.
 */
export function OfflineGuard() {
  const [offline, setOffline] = useState(false);
  const [small, setSmall] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});

    let wait = 0;
    const lost = () => {
      window.clearTimeout(wait);
      // Phones drop the network for a moment all the time. Only speak up if it lasts.
      wait = window.setTimeout(() => !navigator.onLine && setOffline(true), 1200);
    };
    const back = () => {
      window.clearTimeout(wait);
      setSmall(false);
      setOffline((was) => {
        if (was) toast.success("You're back online.", { id: "online" });
        return false;
      });
    };
    if (!navigator.onLine) lost();
    window.addEventListener("offline", lost);
    window.addEventListener("online", back);
    window.addEventListener("app:offline", lost);
    return () => {
      window.clearTimeout(wait);
      window.removeEventListener("offline", lost);
      window.removeEventListener("online", back);
      window.removeEventListener("app:offline", lost);
    };
  }, []);

  async function check() {
    setChecking(true);
    const reached = await fetch("/api/system-settings", { method: "HEAD", cache: "no-store" }).then(
      () => true,
      () => false,
    );
    setChecking(false);
    if (reached) window.dispatchEvent(new Event("online"));
    else toast.error("Still no connection.", { id: "online" });
  }

  if (!offline) return null;
  const retry = (
    <Button size={small ? "sm" : "lg"} variant={small ? "outline" : "primary"} disabled={checking} onClick={() => void check()}>
      {checking ? "Checking…" : "Try again"}
    </Button>
  );

  if (small)
    return (
      <div role="status" className="fixed inset-x-3 bottom-3 z-[10000] mx-auto flex max-w-lg items-center gap-4 rounded-xl border border-border bg-popover p-4 shadow-2xl sm:bottom-6">
        <WifiOff className="size-5 shrink-0 text-amber" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">You&apos;re offline</p>
          <p className="text-[13px] text-muted-foreground">Changes won&apos;t save until you reconnect.</p>
        </div>
        {retry}
      </div>
    );

  return (
    <div role="alertdialog" aria-labelledby="offline-title" aria-describedby="offline-body" className="fixed inset-0 z-[10000] grid place-items-center overflow-y-auto bg-background px-5 py-10 text-center">
      <div className="w-full max-w-xl">
        <UnpluggedScene />
        <h2 id="offline-title" className="heading-page mt-8">You&apos;re offline</h2>
        <p id="offline-body" className="lede mx-auto mt-4 max-w-md">Check your Wi-Fi or mobile data. This page comes back by itself when you reconnect, with everything you had typed.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {retry}
          <Button size="lg" variant="outline" onClick={() => setSmall(true)}>Keep reading</Button>
        </div>
      </div>
    </div>
  );
}
