import { useId } from "react";
import { cn } from "@/lib/cn";

export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("font-serif font-semibold tracking-[-0.025em]", className)}>Finders</span>;
}

/**
 * The Finders mark: an F that looks up at a guiding star, on a cobalt tile.
 * The same drawing is in public/logo.svg; the PNG and ICO icons are exported from it.
 */
export function BrandMark({ className }: { className?: string }) {
  const id = `finders-mark-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("size-8 shrink-0 select-none", className)}>
      <defs>
        <linearGradient id={id} x1="6" y1="0" x2="42" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3B8BFF" />
          <stop offset=".55" stopColor="#1B55E0" />
          <stop offset="1" stopColor="#1238A8" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#${id})`} />
      <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="12.25" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1.5" />
      <path
        d="M16 37.5V20.5a7.5 7.5 0 0 1 7.5-7.5h.7M16 26.5h13"
        fill="none"
        stroke="#fff"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="brand-star"
        d="M36 6.5c.75 5.4 2.6 7.25 8 8-5.4.75-7.25 2.6-8 8-.75-5.4-2.6-7.25-8-8 5.4-.75 7.25-2.6 8-8Z"
        fill="#FFD071"
      />
    </svg>
  );
}
