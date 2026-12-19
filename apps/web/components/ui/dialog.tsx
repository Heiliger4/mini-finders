"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

export function Dialog({
  open,
  onOpenChange,
  children,
  wide = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  /** Up to 768px instead of 512px (previews, larger forms). */
  wide?: boolean;
}) {
  // Escape closes, and the page behind stays put while the dialog is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onOpenChange(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  // Rendered at the end of <body>: inside a panel with a blur (backdrop-filter) or a
  // transform, "fixed" would be relative to that panel and the dialog would be cut off.
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4 sm:p-6">
      <div
        className="fixed inset-0 bg-scrim/45"
        onClick={() => onOpenChange(false)}
      />
      <div className={cn("relative z-10 w-full", wide ? "max-w-3xl" : "max-w-lg")}>{children}</div>
    </div>,
    document.body,
  );
}

export function DialogContent({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className={cn(
        "relative w-full rounded-2xl border border-border bg-card p-6 shadow-2xl transition-colors",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function DialogHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("space-y-1.5", className)}>{children}</div>;
}

export function DialogTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3 className={cn("font-display text-lg font-bold tracking-tight text-foreground", className)}>
      {children}
    </h3>
  );
}
