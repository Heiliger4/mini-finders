"use client";

import { useEffect, useState } from "react";
import { WifiOff, RefreshCw, Sparkles, Coffee, Radio, CheckCircle2 } from "lucide-react";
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
      toast.success("🎉 Connection restored! You are back online.", {
        icon: <CheckCircle2 className="size-4 text-primary" />,
      });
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
      if (res || navigator.onLine) {
        setIsOffline(false);
        toast.success("Connection re-established!");
      } else {
        toast.error("Still offline... Wifi pigeons haven't returned yet!");
      }
    } catch {
      toast.error("Still offline... Check your connection!");
    } finally {
      setIsTesting(false);
    }
  }

  if (!isOffline) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-background/80 backdrop-blur-2xl animate-in fade-in duration-300">
      <div className="relative w-full max-w-lg rounded-3xl border border-primary/30 bg-card p-6 sm:p-8 shadow-2xl space-y-6 text-center overflow-hidden">
        {/* Ambient Glow */}
        <div className="pointer-events-none absolute -top-24 -left-24 size-48 rounded-full bg-primary/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 size-48 rounded-full bg-accent/20 blur-3xl" />

        {/* Icon & Pulse Badge */}
        <div className="relative mx-auto flex size-20 items-center justify-center rounded-3xl border border-primary/30 bg-primary/10 text-primary shadow-inner">
          <WifiOff className="size-10 text-primary animate-pulse" />
          <span className="absolute -top-1 -right-1 flex size-4">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex size-4 rounded-full bg-amber-500" />
          </span>
        </div>

        {/* Humorous Title & Subtitle */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-400">
            <Coffee className="size-3.5" />
            <span>INTERNET ON A COFFEE BREAK</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-foreground tracking-tight">
            Oops! Connection Lost 🌐
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-md mx-auto">
            Looks like your WiFi connection took an unexpected nap or the carrier pigeons lost their way in hyperspace!
          </p>
        </div>

        {/* Funny Status Card */}
        <div className="rounded-2xl border border-border/60 bg-muted/40 p-4 space-y-2.5 text-left text-xs">
          <div className="flex items-center justify-between font-bold text-foreground">
            <span className="flex items-center gap-1.5 text-primary">
              <Radio className="size-3.5" /> Signal Diagnostics
            </span>
            <span className="text-amber-400 font-mono text-[11px]">DISCONNECTED</span>
          </div>
          <div className="space-y-1 text-muted-foreground leading-relaxed">
            <p>• 🛰️ <strong>Packets:</strong> Floating in zero gravity</p>
            <p>• 💡 <strong>Pro Tip:</strong> Check your router, toggle WiFi, or enjoy a 2-minute coffee break!</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button
            onClick={() => void testConnection()}
            disabled={isTesting}
            className="w-full sm:w-auto h-11 rounded-xl px-7 text-xs font-bold gap-2 shadow-lg shadow-primary/20 bg-primary text-primary-foreground hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isTesting ? "animate-spin" : ""}`} />
            <span>{isTesting ? "Testing Connection..." : "Try Reconnecting Now"}</span>
          </Button>

          <Button
            variant="outline"
            onClick={() => setIsOffline(false)}
            className="w-full sm:w-auto h-11 rounded-xl px-5 text-xs font-semibold border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted transition cursor-pointer"
          >
            Dismiss & Keep Browsing
          </Button>
        </div>
      </div>
    </div>
  );
}
