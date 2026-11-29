"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext } from "react";
import { api, ApiError } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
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
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
