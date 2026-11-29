"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Dashboard Error Boundary caught error]:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="mx-auto max-w-md rounded-2xl border border-border/80 bg-card p-8 shadow-xl">
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-500">
          <AlertTriangle className="size-7" />
        </div>
        <h2 className="font-display text-2xl font-bold text-foreground">Workspace couldn't load</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {error.message || "We encountered a issue loading your workspace panel."}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={() => reset()} className="gap-2">
            <RefreshCw className="size-4" /> Reload Workspace
          </Button>
          <Link href="/dashboard?tab=overview">
            <Button variant="outline" className="gap-2">
              <LayoutDashboard className="size-4" /> Reset View
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
