"use client";

import { cn } from "@/lib/cn";
import { SelectField } from "@/components/ui/custom-select";

const field =
  "w-full rounded-lg border border-input bg-card px-3.5 text-sm text-foreground outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground/80 hover:border-foreground/30 focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:opacity-60";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("h-10", field, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("min-h-24 py-2", field, className)} {...props} />;
}

/**
 * Select — backed by the fully custom SelectField component so it can be
 * styled pixel-perfectly and gets all the micro-interaction goodies.
 *
 * Accepts the same API as a native <select>: children should be <option> elements.
 * We read them to build the options list for SelectField.
 */
export function Select({
  className,
  children,
  value,
  onChange,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  // Extract options from <option> children
  const options: { label: string; value: string }[] = [];
  const childArray = Array.isArray(children) ? children.flat() : [children];
  for (const child of childArray) {
    if (
      child &&
      typeof child === "object" &&
      "props" in child &&
      (child as React.ReactElement).type === "option"
    ) {
      const el = child as React.ReactElement<React.OptionHTMLAttributes<HTMLOptionElement>>;
      const v = String(el.props.value ?? el.props.children ?? "");
      const l = String(el.props.children ?? v);
      options.push({ value: v, label: l });
    }
  }

  return (
    <SelectField
      value={String(value ?? "")}
      onChange={(v) => {
        if (onChange) {
          // Synthesise a change event so existing handlers work
          onChange({ target: { value: v } } as React.ChangeEvent<HTMLSelectElement>);
        }
      }}
      options={options}
      placeholder="Select…"
      className={className}
      disabled={props.disabled}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-sm font-medium text-foreground", className)} {...props} />;
}
