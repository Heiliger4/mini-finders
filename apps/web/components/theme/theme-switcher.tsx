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
    return <span className={cn("size-9 rounded-full border border-border/80 bg-background/50", className)} />;
  }

  const TriggerIcon = resolvedTheme === "dark" ? Moon : Sun;

  return (
    <div ref={box} className={cn("relative", className)}>
      <motion.button
        whileHover={{ scale: 1.08, rotate: open ? 0 : 15 }}
        whileTap={{ scale: 0.92 }}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="grid size-9 cursor-pointer place-items-center rounded-full border border-border/80 bg-background/90 text-foreground shadow-sm backdrop-blur-md transition-all duration-300 hover:border-primary hover:bg-primary/15 hover:text-foreground hover:shadow-md hover:shadow-primary/10 focus:outline-none focus:ring-2 focus:ring-primary/20"
        aria-label={`Appearance, ${resolvedTheme} mode`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <TriggerIcon className="size-4 transition-transform duration-300" />
      </motion.button>

      {mounted && open && coords && createPortal(
        <AnimatePresence key="theme-switcher-portal-presence">
          <motion.div
            id="theme-switcher-portal"
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -6 }}
            transition={{ type: "spring", stiffness: 450, damping: 25 }}
            role="listbox"
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: coords.left !== undefined ? `${coords.left}px` : undefined,
              right: coords.right !== undefined ? `${coords.right}px` : undefined,
            }}
            className="z-[9999] w-48 overflow-hidden rounded-2xl border border-border/80 bg-popover/98 p-1.5 shadow-2xl backdrop-blur-2xl"
          >
            <div className="px-2.5 py-1.5 border-b border-border/40 mb-1">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">
                Appearance
              </p>
            </div>
            <div className="flex flex-col gap-1">
              {OPTIONS.map((o) => {
                const isSelected = theme === o.id;
                const Icon = o.icon;
                return (
                  <motion.button
                    key={o.id}
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.97 }}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setTheme(o.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.98]",
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                        : "text-foreground/80 hover:bg-accent hover:text-foreground",
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={cn(
                        "grid size-6 place-items-center rounded-lg transition-transform duration-300 group-hover:scale-110",
                        isSelected ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground group-hover:text-primary"
                      )}>
                        <Icon className="size-3.5" />
                      </span>
                      <span>{o.label}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {o.id === "system" && !isSelected && (
                        <span className="text-[10px] font-medium text-muted-foreground/70 uppercase">{systemTheme}</span>
                      )}
                      {isSelected && <Check className="size-3.5 text-primary-foreground" />}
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
