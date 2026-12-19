import { daysUntil } from "@/lib/scholarship";
import { Badge } from "@/components/ui/card";

export function DeadlineBadge({
  deadline,
}: {
  deadline?: string | null;
}) {
  const days = daysUntil(deadline);
  const label =
    days == null ? "No deadline given" : days < 0 ? "Closed" : days === 0 ? "Due today" : days === 1 ? "1 day left" : `${days} days left`;
  const tone =
    days == null ? "muted" : days < 0 ? "muted" : days === 0 || days <= 14 ? "urgent" : days <= 60 ? "amber" : "emerald";

  return (
    <Badge tone={tone} suppressHydrationWarning>
      {label}
    </Badge>
  );
}
