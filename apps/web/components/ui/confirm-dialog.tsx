"use client";

import { useState } from "react";
import { Trash2, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function ConfirmDialog({
  open,
  title,
  body,
  description,
  confirmLabel = "Confirm",
  danger,
  variant,
  busy,
  onConfirm,
  onCancel,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  body?: string;
  description?: string;
  confirmLabel?: string;
  danger?: boolean;
  variant?: "danger" | "warning" | "info";
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const [working, setWorking] = useState(false);
  const locked = busy || working;
  if (!open) return null;

  const contentText = body ?? description ?? "";
  const isDanger = danger ?? (variant === "danger" || variant === undefined);

  function handleClose() {
    if (locked) return;
    if (onCancel) onCancel();
    if (onOpenChange) onOpenChange(false);
  }

  async function handleConfirm() {
    setWorking(true);
    try {
      await onConfirm();
    } finally {
      setWorking(false);
    }
  }

  const Icon = isDanger ? Trash2 : HelpCircle;

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center p-4 animate-in fade-in duration-200">
      <button
        type="button"
        className="absolute inset-0 bg-scrim/45"
        onClick={handleClose}
        aria-label="Close dialog"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md rounded-3xl border border-border/80 bg-card p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200"
      >
        <div className="flex items-start gap-3.5 border-b border-border/40 pb-4">
          <div
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-2xl border",
              isDanger
                ? "bg-rose-500/10 border-rose-500/30 text-rose-500"
                : "bg-primary-soft border-primary-border text-primary"
            )}
          >
            <Icon className="size-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-foreground">{title}</h3>
            {contentText && <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{contentText}</p>}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            type="button"
            variant="muted"
            size="sm"
            onClick={handleClose}
            disabled={locked}
            className="px-4 text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => void handleConfirm()}
            disabled={locked}
            className={cn(
              "rounded-xl px-5 text-xs font-bold shadow-md",
              isDanger && "bg-destructive text-destructive-foreground hover:bg-destructive/90",
            )}
          >
            {locked ? "Working…" : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
