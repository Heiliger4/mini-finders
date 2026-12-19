"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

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
    <div className="page-shell py-24 md:py-32">
      <div className="max-w-xl" role="alert">
        <h1 className="heading-page">{"Your workspace didn\u2019t load"}</h1>
        <p className="lede mt-4">Nothing you saved is lost. Try again, or go back to the overview.</p>
        {error.digest && <p className="mt-3 text-[13px] text-muted-foreground">Reference: {error.digest}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => reset()}>
            Try again
          </Button>
          <ButtonLink href="/dashboard?tab=overview" variant="outline" size="lg">
            Back to overview
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
