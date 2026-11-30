"use client";

import { type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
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
  if (!open || typeof document === "undefined") return null;

  // Rendered at the end of <body>: inside a panel with a blur (backdrop-filter) or a
  // transform, "fixed" would be relative to that panel and the dialog would be cut off.
  return createPortal(
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4 sm:p-6">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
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
        "relative w-full rounded-2xl border border-border bg-card p-6 shadow-2xl transition-all",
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
