"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronRight, Crown, LayoutDashboard, LogOut, ShieldCheck, Sparkles, User } from "lucide-react";
import { AnimatePresence, m as motion } from "framer-motion";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { cn } from "@/lib/cn";
import { getAvatarUrl } from "@/lib/url";

const CB_KEY = "avatar_cb";

export function UserButton() {
  const { me, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [cb, setCb] = useState(() =>
    typeof window !== "undefined" ? (sessionStorage.getItem(CB_KEY) ?? "") : "",
  );

  const pAvatar = me?.profile?.avatar_url;
  const uImage = me?.user?.image;
  const rawAvatar =
    pAvatar && !pAvatar.includes("licdn.com")
      ? pAvatar
      : uImage && !uImage.includes("licdn.com")
        ? uImage
        : "";
  const photo = getAvatarUrl(rawAvatar, cb);

  useEffect(() => {
    setImgError(false);
  }, [photo]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onStorage(e: StorageEvent) {
      if (e.key === CB_KEY && e.newValue) setCb(e.newValue);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    window.addEventListener("storage", onStorage);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  if (!me || !me.user) return null;

  const name = me.profile?.full_name || me.user?.name || me.user?.email || "User";
  const initial = name[0]?.toUpperCase() ?? "F";

  const planName = typeof me.plan === "string" ? me.plan : (me.plan as { name?: string } | null)?.name;
  const roleLabel = me.isSuperAdmin
    ? "Super Admin"
    : me.isAdmin
      ? "Admin"
      : me.isManager
        ? "Manager"
        : planName
          ? `${planName} Plan`
          : "Free Plan";

  async function handleSignOut() {
    setOpen(false);
    toast.success("Signed out successfully");
    await signOut();
  }

  return (
    <div ref={ref} className="relative">
      {/* Profile Avatar Button with Micro-Interaction */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="relative grid size-10 overflow-hidden rounded-full p-0.5 ring-2 ring-border/80 transition-all duration-300 hover:ring-primary focus:outline-none focus:ring-2 focus:ring-primary"
      >
        <span className="relative size-full overflow-hidden rounded-full bg-muted">
          {photo && !imgError ? (
            <img
              src={photo}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="size-full object-cover transition-transform duration-300 hover:scale-110"
            />
          ) : (
            <span className="grid size-full place-items-center bg-primary font-display text-xs font-black text-primary-foreground shadow-inner ring-1 ring-white/20">
              {initial}
            </span>
          )}
        </span>

      </motion.button>

      {/* Animated Profile Dropdown Menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={{ type: "spring", stiffness: 400, damping: 25 }}
            role="menu"
            className="fixed inset-x-3 top-[calc(var(--nav-h)+0.4rem)] z-50 w-auto origin-top overflow-hidden rounded-2xl border border-border/80 bg-popover/95 p-2 shadow-2xl backdrop-blur-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2.5 sm:w-[min(320px,calc(100vw-1.5rem))] sm:origin-top-right"
          >
            {/* Header User Details */}
            <div className="flex items-center gap-3 rounded-xl border border-border/40 bg-muted/40 p-3">
              <span className="relative grid size-11 shrink-0 overflow-hidden rounded-full ring-2 ring-primary/20 bg-muted">
                {photo && !imgError ? (
                  <img
                    src={photo}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="grid size-full place-items-center bg-primary font-display text-sm font-black text-primary-foreground shadow-inner ring-1 ring-white/20">
                    {initial}
                  </span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-foreground">{name}</p>
                  {me.isSuperAdmin ? (
                    <Sparkles className="size-4 shrink-0 text-purple-500 fill-purple-500/20" />
                  ) : me.isAdmin ? (
                    <Crown className="size-4 shrink-0 text-amber-500" />
                  ) : me.isManager ? (
                    <ShieldCheck className="size-4 shrink-0 text-emerald-500" />
                  ) : null}
                </div>
                <p className="truncate text-xs font-medium text-muted-foreground">{me.user.email}</p>
                <div className="mt-1.5 flex items-center gap-1">
                  {me.isSuperAdmin ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-purple-500/40 bg-purple-500/10 px-2.5 py-0.5 text-[10px] font-black text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/40 shadow-xs">
                      <Sparkles className="size-2.5 fill-purple-500/30 text-purple-600 dark:text-purple-300" />
                      Super Admin
                    </span>
                  ) : me.isAdmin ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40 shadow-xs">
                      <Crown className="size-2.5 text-amber-600 dark:text-amber-400" />
                      Admin
                    </span>
                  ) : me.isManager ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40 shadow-xs">
                      <ShieldCheck className="size-2.5 text-emerald-600 dark:text-emerald-400" />
                      Manager
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                      <Sparkles className="size-2.5" />
                      {roleLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="my-1.5 h-px bg-border/60" />

            {/* Menu Items strictly Dashboard, Profile Settings & Sign Out */}
            <div className="space-y-1">
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent hover:text-primary active:scale-[0.98]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-110">
                    <LayoutDashboard className="size-4" />
                  </span>
                  <span>Dashboard</span>
                </div>
                <ChevronRight className="size-4 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-primary" />
              </Link>

              <Link
                href="/dashboard?tab=profile"
                onClick={() => setOpen(false)}
                className="group flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground active:scale-[0.98]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-110">
                    <User className="size-4" />
                  </span>
                  <span>Profile Settings</span>
                </div>
                <ChevronRight className="size-4 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="my-1.5 h-px bg-border/60" />

            {/* Sign Out Action with Micro-Interactions */}
            <motion.button
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => void handleSignOut()}
              className="group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-destructive transition-all duration-300 hover:bg-destructive/15 hover:text-destructive active:scale-[0.98]"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-7 place-items-center rounded-lg bg-destructive/10 text-destructive transition-all duration-300 group-hover:scale-110 group-hover:bg-destructive group-hover:text-destructive-foreground">
                  <LogOut className="size-4 transition-transform duration-300 group-hover:rotate-12" />
                </span>
                <span className="transition-colors group-hover:font-bold">Sign out</span>
              </div>
              <ChevronRight className="size-4 text-destructive/70 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-destructive" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
