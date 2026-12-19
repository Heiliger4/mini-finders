import { BrandMark } from "@/components/brand/Wordmark";
import { cn } from "@/lib/cn";

/** Full-area loading state: the mark, a thin progress line, and what is loading. */
export function ParticleLoader({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("grid min-h-[calc(100dvh-var(--nav-h))] w-full place-items-center", className)}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <BrandMark className="size-10" />
        <span className="relative mt-6 block h-0.5 w-32 overflow-hidden rounded-full bg-border" aria-hidden>
          <span className="loader-line absolute inset-y-0 left-0 w-1/3 rounded-full bg-primary" />
        </span>
        <p className="mt-4 text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export const GraffitiLoader = ParticleLoader;
