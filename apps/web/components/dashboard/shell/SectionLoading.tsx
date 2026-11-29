import { Loader2 } from "lucide-react";

// Shown in place of a dashboard section while its code is being fetched.
export function SectionLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground" role="status" aria-live="polite">
      <Loader2 className="size-5 animate-spin" />
      <span className="ml-2 text-sm">Loading…</span>
    </div>
  );
}
