"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bookmark, LayoutDashboard, LogOut, User } from "lucide-react";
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
    ? "Super admin"
    : me.isAdmin
      ? "Admin"
      : me.isManager
        ? "Manager"
        : planName
          ? `${planName[0].toUpperCase()}${planName.slice(1)} plan`
          : "Free plan";

  async function handleSignOut() {
    setOpen(false);
    toast.success("Signed out");
    await signOut();
  }

  return (
    <div ref={ref} className="relative">
      {/* Profile Avatar Button with Micro-Interaction */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="relative grid size-10 cursor-pointer overflow-hidden rounded-full border border-border transition-colors hover:border-foreground/40"
      >
        <span className="relative size-full overflow-hidden rounded-full bg-muted">
          {photo && !imgError ? (
            <img
              src={photo}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="size-full object-cover transition-transform duration-200"
            />
          ) : (
            <span className="grid size-full place-items-center bg-primary text-sm font-semibold text-primary-foreground">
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
            transition={{ duration: 0.14 }}
            role="menu"
            className="fixed inset-x-3 top-[calc(var(--nav-h)+0.4rem)] z-50 w-auto origin-top overflow-hidden rounded-xl border border-border bg-popover p-1.5 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2.5 sm:w-[min(320px,calc(100vw-1.5rem))] sm:origin-top-right"
          >
            {/* Header User Details */}
            <div className="flex items-center gap-3 p-3">
              <span className="relative grid size-11 shrink-0 overflow-hidden rounded-full bg-muted">
                {photo && !imgError ? (
                  <img
                    src={photo}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="grid size-full place-items-center bg-primary text-base font-semibold text-primary-foreground">
                    {initial}
                  </span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-foreground">{name}</p>
                </div>
                <p className="truncate text-xs font-medium text-muted-foreground">{me.user.email}</p>
                <p className="mt-1.5">
                  <span className="inline-flex rounded-md bg-primary-soft px-2 py-0.5 text-xs font-medium text-primary">{roleLabel}</span>
                </p>
              </div>
            </div>

            <div className="my-1.5 h-px bg-border/60" />

            {[
              { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
              { href: "/dashboard?tab=saved", label: "Saved scholarships", icon: Bookmark },
              { href: "/dashboard?tab=profile", label: "Profile settings", icon: User },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
              >
                <item.icon className="size-4 text-muted-foreground" />
                {item.label}
              </Link>
            ))}

            <div className="my-1.5 h-px bg-border" />

            <button
              type="button"
              role="menuitem"
              onClick={() => void handleSignOut()}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-muted"
            >
              <LogOut className="size-4 text-muted-foreground" />
              Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
