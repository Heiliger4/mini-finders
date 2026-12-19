import { Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

/** Search box used on every list page: icon, clear button, accessible name. */
export function SearchField({
  value,
  onChange,
  label,
  placeholder,
  className,
}: {
  value: string;
  onChange: (next: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="text"
        role="searchbox"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? label}
        className="h-11 w-full rounded-lg border border-input bg-card pl-10 pr-10 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 hover:border-foreground/30 focus:border-primary focus:ring-3 focus:ring-primary/15"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

/** "Sort: Newest" style control: a quiet label beside a select, in one field. */
export function LabeledSelect({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex h-11 items-center rounded-lg border border-input bg-card pl-3.5 transition-colors hover:border-foreground/30">
      <span className="text-sm text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
