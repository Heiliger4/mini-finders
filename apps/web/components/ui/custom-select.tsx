"use client";

import { useState, useRef, useEffect, useLayoutEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

interface Option {
  label: string;
  value: string;
}

/* ─────────────────────────────────────────────
   Full-width form-field dropdown (replaces <select>)
   Used via the Select export in input.tsx
───────────────────────────────────────────── */
interface SelectFieldProps {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function SelectField({
  value,
  onChange,
  options,
  placeholder = "Select…",
  className,
  disabled,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [highlighted, setHighlighted] = useState<number>(-1);
  const ref = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top?: number; bottom?: number; left: number; width: number }>({
    left: 0,
    width: 0,
  });

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (ref.current?.contains(e.target as Node) || dropdownRef.current?.contains(e.target as Node)) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const updatePos = useCallback(() => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dropdownHeight = Math.min(options.length * 38 + 16, 240);
    const spaceBelow = window.innerHeight - rect.bottom;

    if (spaceBelow < dropdownHeight && rect.top > dropdownHeight) {
      setCoords({
        bottom: window.innerHeight - rect.top + 6,
        top: undefined,
        left: rect.left,
        width: rect.width,
      });
    } else {
      setCoords({
        top: rect.bottom + 6,
        bottom: undefined,
        left: rect.left,
        width: rect.width,
      });
    }
  }, [options.length]);

  const toggleOpen = () => {
    if (disabled) return;
    if (!open) {
      updatePos();
      const idx = options.findIndex((o) => o.value === value);
      setHighlighted(idx >= 0 ? idx : 0);
    }
    setOpen((v) => !v);
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePos();
    window.addEventListener("scroll", updatePos, true);
    window.addEventListener("resize", updatePos);
    return () => {
      window.removeEventListener("scroll", updatePos, true);
      window.removeEventListener("resize", updatePos);
    };
  }, [open, updatePos]);

  // Keyboard navigation
  function handleKey(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        toggleOpen();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (highlighted >= 0 && highlighted < options.length) {
        onChange(options[highlighted].value);
        setOpen(false);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const selected = options.find((o) => o.value === value);

  const dropdownStyle: React.CSSProperties = {
    position: "fixed",
    left: `${coords.left}px`,
    minWidth: `${Math.max(coords.width, 115)}px`,
    zIndex: 9999,
  };
  if (coords.top !== undefined) {
    dropdownStyle.top = `${coords.top}px`;
    dropdownStyle.bottom = "auto";
  } else if (coords.bottom !== undefined) {
    dropdownStyle.bottom = `${coords.bottom}px`;
    dropdownStyle.top = "auto";
  }

  return (
    <div ref={ref} className={cn("relative w-full", className)}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        onKeyDown={handleKey}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          "flex h-[38px] w-full items-center justify-between rounded-[10px] border border-border bg-card px-2 sm:px-3.5 text-xs sm:text-sm text-foreground outline-none transition-all duration-200 cursor-pointer",
          "hover:border-primary/40 focus-visible:border-primary focus-visible:shadow-[0_0_0_3px_hsl(var(--primary)/0.12)]",
          open && "border-primary shadow-[0_0_0_3px_hsl(var(--primary)/0.12)]",
          disabled && "cursor-not-allowed opacity-50",
          className,
        )}
      >
        <span className={cn(!selected && "text-muted-foreground", "truncate")}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          className={cn(
            "size-3 sm:size-4 shrink-0 text-muted-foreground transition-transform duration-300 ml-0.5",
            open && "rotate-180",
          )}
        />
      </button>

      {/* Dropdown panel via Portal */}
      {open &&
        mounted &&
        createPortal(
          <div
            ref={dropdownRef}
            role="listbox"
            style={dropdownStyle}
            className={cn(
              "max-h-60 overflow-y-auto overscroll-contain",
              "rounded-[14px] border border-border/70 bg-card p-1 shadow-[0_12px_40px_rgba(0,0,0,0.3)]",
              "backdrop-blur-2xl backdrop-saturate-150 dropdown-enter",
            )}
          >
            {options.map((opt, i) => {
              const isSelected = opt.value === value;
              const isHighlit = i === highlighted;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlighted(i)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-xs sm:text-sm font-medium cursor-pointer",
                    "transition-all duration-150 active:scale-[0.98]",
                    isSelected
                      ? "bg-primary text-primary-foreground font-semibold"
                      : isHighlit
                        ? "bg-foreground/5 text-foreground"
                        : "text-foreground/80 hover:bg-foreground/5 hover:text-foreground",
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="size-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Compact pill variant — for sort/filter chips
   (keeps backward-compat for existing usages)
───────────────────────────────────────────── */
interface CustomSelectProps {
  value: string | number;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
  fullWidth?: boolean;
}

export function CustomSelect({ value, onChange, options, placeholder, className, fullWidth }: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top?: number; bottom?: number; left?: number; right?: number; width?: number }>({});

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current?.contains(e.target as Node) || dropdownRef.current?.contains(e.target as Node)) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isFullWidth = fullWidth ?? className?.includes("w-full");

  const updatePos = useCallback(() => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dropdownHeight = Math.min(options.length * 36 + 12, 220);
    const spaceBelow = window.innerHeight - rect.bottom;

    if (isFullWidth) {
      if (spaceBelow < dropdownHeight && rect.top > dropdownHeight) {
        setCoords({ bottom: window.innerHeight - rect.top + 6, top: undefined, left: rect.left, width: rect.width });
      } else {
        setCoords({ top: rect.bottom + 6, bottom: undefined, left: rect.left, width: rect.width });
      }
    } else {
      const minW = Math.max(rect.width, 160);
      if (spaceBelow < dropdownHeight && rect.top > dropdownHeight) {
        setCoords({ bottom: window.innerHeight - rect.top + 6, top: undefined, right: window.innerWidth - rect.right, width: minW });
      } else {
        setCoords({ top: rect.bottom + 6, bottom: undefined, right: window.innerWidth - rect.right, width: minW });
      }
    }
  }, [options.length, isFullWidth]);

  const toggleOpen = () => {
    if (!open) updatePos();
    setOpen((v) => !v);
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePos();
    window.addEventListener("scroll", updatePos, true);
    window.addEventListener("resize", updatePos);
    return () => {
      window.removeEventListener("scroll", updatePos, true);
      window.removeEventListener("resize", updatePos);
    };
  }, [open, updatePos]);

  const selected = options.find((o) => o.value == value);

  const dropdownStyle: React.CSSProperties = {
    position: "fixed",
    zIndex: 9999,
  };
  if (coords.width !== undefined) dropdownStyle.width = `${coords.width}px`;
  if (coords.left !== undefined) {
    dropdownStyle.left = `${coords.left}px`;
    dropdownStyle.right = "auto";
  } else if (coords.right !== undefined) {
    dropdownStyle.right = `${coords.right}px`;
    dropdownStyle.left = "auto";
  }
  if (coords.top !== undefined) {
    dropdownStyle.top = `${coords.top}px`;
    dropdownStyle.bottom = "auto";
  } else if (coords.bottom !== undefined) {
    dropdownStyle.bottom = `${coords.bottom}px`;
    dropdownStyle.top = "auto";
  }

  return (
    <div className={cn("relative", isFullWidth && "w-full")} ref={ref}>
      <button
        type="button"
        onClick={toggleOpen}
        className={cn(
          "flex h-8 items-center justify-between gap-2 rounded-full px-4 font-display text-xs font-bold outline-none transition-all duration-200 active:scale-95 focus-visible:ring-2 focus-visible:ring-primary cursor-pointer",
          className,
        )}
      >
        <span className="truncate">{selected?.label || placeholder}</span>
        <ChevronDown className={cn("size-3.5 shrink-0 transition-transform duration-300", open && "rotate-180")} />
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className={cn(
              "overflow-hidden rounded-2xl border border-border/80 bg-card p-1.5 shadow-2xl backdrop-blur-xl dropdown-enter",
            )}
          >
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all duration-150 active:scale-[0.98] hover:bg-muted focus:bg-muted focus:outline-none cursor-pointer",
                  value == opt.value && "bg-primary text-primary-foreground hover:bg-primary focus:bg-primary",
                )}
              >
                <span className="truncate">{opt.label}</span>
                {value == opt.value && <Check className="size-3.5 shrink-0" />}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
