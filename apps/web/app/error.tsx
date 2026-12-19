"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[App Error Boundary caught error]:", error);
  }, [error]);

  return (
    <div className="page-shell py-24 md:py-32">
      <div className="max-w-xl" role="alert">
        <h1 className="heading-page">{"This page didn\u2019t load"}</h1>
        <p className="lede mt-4">Something went wrong on our side. Try again, and if it keeps happening, let us know from the contact page.</p>
        {error.digest && <p className="mt-3 text-[13px] text-muted-foreground">Reference: {error.digest}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => reset()}>
            Try again
          </Button>
          <ButtonLink href="/" variant="outline" size="lg">
            Go to the home page
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
