"use client";

import { Bell, CheckCheck, Check } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, m as motion } from "framer-motion";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { cn } from "@/lib/cn";
import { toast } from "sonner";

type Item = {
  id: string;
  title: string;
  body: string;
  href: string;
  tone: string;
  created_at: string;
};

export function NotificationBell({ align = "right" }: { align?: "left" | "right" }) {
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const list = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api<Item[]>("/notifications"),
    enabled: Boolean(me),
    refetchInterval: 60_000,
  });

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem("finders_read_notifications_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) setReadIds(parsed);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const updateCoords = useCallback(() => {
    if (!box.current) return;
    const rect = box.current.getBoundingClientRect();
    const top = rect.bottom + 8;
    const vw = window.innerWidth;
    const popoverWidth = Math.min(288, vw - 24); // 18rem = 288px

    if (vw < 768 || align === "left") {
      // Center horizontally on screen for mobile / left align mode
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

  function markAsRead(id: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    if (readIds.includes(id)) return;
    const next = [...readIds, id];
    setReadIds(next);
    try {
      localStorage.setItem("finders_read_notifications_v1", JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  function markAllAsRead() {
    const allIds = (list.data ?? []).map((n) => n.id);
    const next = Array.from(new Set([...readIds, ...allIds]));
    setReadIds(next);
    try {
      localStorage.setItem("finders_read_notifications_v1", JSON.stringify(next));
    } catch {
      /* ignore */
    }
    toast.success("Marked all notifications as read");
  }

  useEffect(() => {
    function close(e: MouseEvent) {
      const target = e.target as Node;
      if (box.current?.contains(target)) return;
      const portalEl = document.getElementById("notification-bell-portal");
      if (portalEl?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (!me) return null;
  const items = list.data ?? [];
  const unreadItems = items.filter((n) => !readIds.includes(n.id));

  return (
    <div ref={box} className="relative">
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="size-4" />
        {unreadItems.length > 0 && (
          <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[11px] font-semibold leading-none text-destructive-foreground">
            {unreadItems.length > 9 ? "9+" : unreadItems.length}
          </span>
        )}
      </motion.button>

      {mounted && open && coords && createPortal(
        <AnimatePresence key="notification-portal-presence">
          <motion.div
            id="notification-bell-portal"
            initial={{ opacity: 0, scale: 0.95, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -6 }}
            transition={{ duration: 0.14 }}
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: coords.left !== undefined ? `${coords.left}px` : undefined,
              right: coords.right !== undefined ? `${coords.right}px` : undefined,
            }}
            className="z-[9999] w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-border bg-popover shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
              <div>
                <p className="font-display text-sm font-bold text-foreground">Notifications</p>
                <p className="text-xs text-muted-foreground">Deadlines & alerts</p>
              </div>
              {unreadItems.length > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  <CheckCheck className="size-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
              {items.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">Nothing due. Deadlines from your tracker show up here.</p>
              ) : (
                items.map((n) => {
                  const isRead = readIds.includes(n.id);
                  return (
                    <div
                      key={n.id}
                      className={cn(
                        "group relative flex items-start justify-between gap-2 px-4 py-3 transition-colors hover:bg-muted/60",
                        isRead ? "opacity-60 bg-muted/20" : "bg-card"
                      )}
                    >
                      <Link
                        href={n.href}
                        onClick={() => {
                          markAsRead(n.id);
                          setOpen(false);
                        }}
                        className="flex-1 min-w-0"
                      >
                        <div className="flex items-center gap-2">
                          {!isRead && <span className="size-2 rounded-full bg-primary shrink-0 self-start mt-1" />}
                          <p className={cn("text-sm font-semibold line-clamp-2", n.tone === "urgent" ? "text-urgent" : n.tone === "amber" ? "text-amber" : "text-primary")}>
                            {n.title}
                          </p>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[13px] text-muted-foreground">{n.body}</p>
                      </Link>

                      {!isRead && (
                        <button
                          type="button"
                          onClick={(e) => markAsRead(n.id, e)}
                          title="Mark as read"
                          className="mt-0.5 p-1 rounded-lg text-muted-foreground hover:bg-primary-soft hover:text-primary transition-colors cursor-pointer shrink-0"
                        >
                          <Check className="size-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
