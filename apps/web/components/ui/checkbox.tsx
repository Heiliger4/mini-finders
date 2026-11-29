import { cn } from "@/lib/cn";

export function Checkbox({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  id?: string;
}) {
  const hid = id ?? label.replace(/\s+/g, "-").toLowerCase();
  return (
    <label htmlFor={hid} className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
      <input
        id={hid}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 shrink-0 rounded border-border accent-[hsl(var(--primary))]"
      />
      <span>{label}</span>
    </label>
  );
}

export function Separator({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-border", className)} />;
}
