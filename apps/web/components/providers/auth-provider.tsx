"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useRef } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { FirstPassword } from "@/components/auth/FirstPassword";
import type { Me } from "@/lib/types";

const AuthContext = createContext<{
  me: Me | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}>({ me: null, loading: true, refresh: async () => {}, signOut: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await api<Me>("/me");
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status >= 500)) return null;
        if (e instanceof TypeError) return null;
        throw e;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  // A request was refused as "not signed in". Ask the server again; if the session is
  // really gone, say so and go to the sign-in page instead of showing a stale dashboard.
  const checking = useRef(false);
  useEffect(() => {
    const onUnauthorized = async () => {
      if (checking.current || !q.data) return;
      checking.current = true;
      try {
        const fresh = await qc.fetchQuery({ queryKey: ["me"], queryFn: () => api<Me>("/me").catch(() => null), staleTime: 0 });
        if (!fresh) {
          qc.setQueryData(["me"], null);
          toast.error("Your sign-in has expired. Please sign in again.");
          // Clear the dead cookie first: while it exists, the middleware sends /auth back
          // to /dashboard, which would loop.
          await authClient.signOut().catch(() => {});
          qc.clear();
          if (window.location.pathname.startsWith("/dashboard")) {
            window.location.href = "/auth";
          }
        }
      } finally {
        window.setTimeout(() => {
          checking.current = false;
        }, 5_000);
      }
    };
    window.addEventListener("app:unauthorized", onUnauthorized);
    return () => window.removeEventListener("app:unauthorized", onUnauthorized);
  }, [q.data, qc]);

  async function signOut() {
    await authClient.signOut();
    qc.clear();
    window.location.href = "/";
  }

  return (
    <AuthContext.Provider
      value={{
        me: q.data ?? null,
        loading: q.isPending,
        refresh: async () => {
          await qc.invalidateQueries({ queryKey: ["me"] });
          await q.refetch();
        },
        signOut,
      }}
    >
      {/* With a temporary password, choosing a new one comes before every page. */}
      {q.data?.mustChangePassword ? <FirstPassword /> : children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
