import { cn } from "@/lib/cn";

export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("font-display font-extrabold tracking-tight", className)}>Finders</span>;
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src="/logo-192.png"
      alt="Finders Logo"
      width={192}
      height={173}
      decoding="async"
      className={cn("size-8 shrink-0 object-contain select-none", className)}
    />
  );
}







