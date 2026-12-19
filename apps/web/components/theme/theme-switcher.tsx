"use client";

import { Monitor, Moon, Sun, Check } from "lucide-react";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m as motion } from "framer-motion";
import { cn } from "@/lib/cn";

const OPTIONS = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const;

export function ThemeSwitcher({ className, align = "right" }: { className?: string; align?: "left" | "right" }) {
  const { theme, setTheme, resolvedTheme, systemTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  const updateCoords = useCallback(() => {
    if (!box.current) return;
    const rect = box.current.getBoundingClientRect();
    const top = rect.bottom + 8;
    const vw = window.innerWidth;
    const popoverWidth = 192; // 12rem = 192px

    if (vw < 768 || align === "left") {
      let left = (vw - popoverWidth) / 2;
      left = Math.max(12, Math.min(left, vw - popoverWidth - 12));
      setCoords({ top, left });
    } else {
      let right = vw - rect.right;
      if (vw - right - popoverWidth < 12) {
        right = vw - popoverWidth - 12;
      }
      right = Math.max(12, right);
      setCoords({ top, right });
    }
  }, [align]);

  useEffect(() => {
    if (open) {
      updateCoords();
      window.addEventListener("scroll", updateCoords, true);
      window.addEventListener("resize", updateCoords);
      return () => {
        window.removeEventListener("scroll", updateCoords, true);
        window.removeEventListener("resize", updateCoords);
      };
    }
  }, [open, updateCoords]);

  useEffect(() => {
    function close(e: MouseEvent) {
      const target = e.target as Node;
      if (box.current?.contains(target)) return;
      const portalEl = document.getElementById("theme-switcher-portal");
      if (portalEl?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (!mounted) {
    return <span className={cn("block size-10", className)} />;
  }

  const TriggerIcon = resolvedTheme === "dark" ? Moon : Sun;

  return (
    <div ref={box} className={cn("relative", className)}>
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label={`Appearance, ${resolvedTheme} mode`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <TriggerIcon className="size-4 transition-transform duration-200" />
      </motion.button>

      {mounted && open && coords && createPortal(
        <AnimatePresence key="theme-switcher-portal-presence">
          <motion.div
            id="theme-switcher-portal"
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -6 }}
            transition={{ duration: 0.14 }}
            role="listbox"
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: coords.left !== undefined ? `${coords.left}px` : undefined,
              right: coords.right !== undefined ? `${coords.right}px` : undefined,
            }}
            className="z-[9999] w-44 overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-xl"
          >
            <div className="flex flex-col">
              {OPTIONS.map((o) => {
                const isSelected = theme === o.id;
                const Icon = o.icon;
                return (
                  <motion.button
                    key={o.id}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setTheme(o.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "group flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-sm "
                        : "text-foreground/80 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="size-4" />
                      <span>{o.label}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {o.id === "system" && !isSelected && (
                        <span className="text-[11px] font-medium text-muted-foreground/70">{systemTheme}</span>
                      )}
                      {isSelected && <Check className="size-4" />}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
