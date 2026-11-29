import { daysUntil } from "@/lib/scholarship";
import { Badge } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export function DeadlineBadge({
  deadline,
  overlay,
  variant,
}: {
  deadline?: string | null;
  overlay?: boolean;
  variant?: "default" | "card";
}) {
  const days = daysUntil(deadline);
  const label =
    days == null ? "Open" : days < 0 ? "Expired" : days === 0 ? "Due today" : `${days} days left`;
  const tone =
    days == null ? "muted" : days < 0 ? "muted" : days === 0 || days <= 14 ? "urgent" : days <= 60 ? "amber" : "emerald";

  if (variant === "card") {
    return (
      <span
        suppressHydrationWarning
        className={cn(
          "inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest text-red-600 shadow-lg"
        )}
      >
        {label}
      </span>
    );
  }

  if (overlay) {
    const overlayTone =
      days == null
        ? "border-white/20 bg-white/10 text-white"
        : days < 0
          ? "border-white/10 bg-black/50 text-white/70"
          : days <= 14
            ? "border-red-400/30 bg-red-500/20 text-red-50"
            : days <= 60
              ? "border-amber-400/30 bg-amber-500/20 text-amber-50"
              : "border-primary/30 bg-primary/20 text-foreground";
    return (
      <span
        suppressHydrationWarning
        className={cn(
          "inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm backdrop-blur-md",
          overlayTone,
        )}
      >
        {label}
      </span>
    );
  }

  return (
    <Badge tone={tone} suppressHydrationWarning>
      {label}
    </Badge>
  );
}
