import { cn } from "@/lib/cn";

export function AppLoadingState({
  title = "Loading",
  description,
  className,
  compact = false,
}: {
  title?: string;
  description?: string;
  className?: string;
  compact?: boolean;
}) {
  const spinner = <span className="size-5 shrink-0 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden />;
  if (compact) {
    return (
      <div role="status" className={cn("flex items-center justify-center gap-3 p-4 text-sm text-muted-foreground", className)}>
        {spinner}
        {title}
      </div>
    );
  }
  return (
    <div role="status" className={cn("flex flex-col items-center justify-center px-4 py-16 text-center", className)}>
      {spinner}
      <p className="mt-4 text-[15px] font-medium text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>}
    </div>
  );
}
