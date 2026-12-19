import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Label } from "@/components/ui/input";
import { cn } from "@/lib/cn";

type ControlProps = {
  id: string;
  className: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Label, icon, control, and one line of help or error, wired together for screen readers. */
export function AuthField({
  id,
  label,
  error,
  hint,
  icon: Icon,
  action,
  trailing,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  icon: LucideIcon;
  action?: ReactNode;
  trailing?: ReactNode;
  children: (props: ControlProps) => ReactNode;
}) {
  const message = error ?? hint;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <Label htmlFor={id} className="mb-0">
          {label}
        </Label>
        {action}
      </div>
      <div className="group relative">
        <Icon
          className={cn(
            "pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 transition-colors",
            error ? "text-urgent" : "text-muted-foreground group-focus-within:text-primary",
          )}
        />
        {children({
          id,
          className: cn("h-12 pl-11 text-base", error && "border-urgent hover:border-urgent focus:border-urgent focus:ring-urgent/15"),
          "aria-invalid": error ? true : undefined,
          "aria-describedby": message ? `${id}-message` : undefined,
        })}
        {trailing}
      </div>
      {message && (
        <p id={`${id}-message`} role={error ? "alert" : "status"} className={cn("mt-2 text-[13px]", error ? "text-urgent" : "text-muted-foreground")}>
          {message}
        </p>
      )}
    </div>
  );
}

const LEVELS = ["Use at least 8 characters.", "Good. Add length or a symbol to make it stronger.", "Strong password."];

/** Says whether a new password is long enough, and whether it could be better. */
export function PasswordMeter({ value }: { value: string }) {
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(value)).length;
  const level = value.length < 8 ? 0 : value.length >= 12 && kinds >= 3 ? 2 : 1;
  const lit = value ? level + 1 : 0;
  return (
    <div className="-mt-2">
      <div className="grid grid-cols-3 gap-1.5" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span
            key={n}
            className={cn(
              "h-1 rounded-full transition-colors",
              n > lit ? "bg-border" : level === 0 ? "bg-urgent" : level === 1 ? "bg-amber" : "bg-emerald",
            )}
          />
        ))}
      </div>
      <p className="mt-2 text-[13px] text-muted-foreground" aria-live="polite">
        {LEVELS[level]}
      </p>
    </div>
  );
}
