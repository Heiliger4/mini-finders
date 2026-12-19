import { useId } from "react";
import { cn } from "@/lib/cn";

export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("font-serif font-semibold tracking-[-0.025em]", className)}>Finders</span>;
}

/**
 * The Finders mark: an F found under a magnifier, on a blue tile. The same drawing is in
 * public/logo.svg, and the favicon and app icons are exported from it.
 */
export function BrandMark({ className }: { className?: string }) {
  const id = `finders-mark-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("size-8 shrink-0 select-none", className)}>
      <defs>
        <linearGradient id={id} x1="4" y1="0" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B8BFF" />
          <stop offset="1" stopColor="#1442BE" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill={`url(#${id})`} />
      <g className="brand-lens" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="22" cy="21.5" r="12.8" strokeWidth="4.2" />
        <path d="M31.8 31.3l7.2 7.2" strokeWidth="5.2" />
        <path d="M18.4 27.8V15.6h8M18.4 21.6h6.2" strokeWidth="3.5" />
      </g>
    </svg>
  );
}
