"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function OfflineGuard() {
  const [isOffline, setIsOffline] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    // Check initial online status
    if (typeof window !== "undefined" && !navigator.onLine) {
      setIsOffline(true);
    }

    function handleOffline() {
      setIsOffline(true);
    }

    function handleOnline() {
      setIsOffline(false);
      toast.success("You're back online.");
    }

    function handleCustomOffline() {
      if (typeof window !== "undefined" && !navigator.onLine) {
        setIsOffline(true);
      }
    }

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    window.addEventListener("app:offline", handleCustomOffline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("app:offline", handleCustomOffline);
    };
  }, []);

  async function testConnection() {
    setIsTesting(true);
    try {
      // Fetch small cache-busting endpoint or HEAD request
      const res = await fetch("/api/system-settings", { method: "HEAD", cache: "no-store" }).catch(() => null);
      if (res) {
        setIsOffline(false);
        toast.success("You're back online.");
      } else {
        toast.error("Still offline. Check your connection.");
      }
    } catch {
      toast.error("Still offline. Check your connection.");
    } finally {
      setIsTesting(false);
    }
  }

  if (!isOffline) return null;

  // A bar, not a takeover: whatever the person was reading or writing stays on screen.
  return (
    <div
      role="alert"
      className="fixed inset-x-3 bottom-3 z-[10000] mx-auto flex max-w-lg items-center gap-4 rounded-xl border border-border bg-popover p-4 shadow-2xl sm:bottom-6"
    >
      <WifiOff className="size-5 shrink-0 text-amber" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">You&apos;re offline</p>
        <p className="text-[13px] text-muted-foreground">You can keep reading. Changes won&apos;t save until you reconnect.</p>
      </div>
      <Button size="sm" variant="outline" disabled={isTesting} onClick={() => void testConnection()}>
        {isTesting ? "Checking…" : "Try again"}
      </Button>
    </div>
  );
}
