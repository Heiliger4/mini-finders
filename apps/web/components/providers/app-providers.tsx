"use client";

import { ApiError } from "@/lib/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useState } from "react";
import { AuthProvider } from "./auth-provider";
import { MotionProvider } from "./motion-provider";
import { PageTracker } from "./page-tracker";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { AppToaster } from "@/components/ui/toaster";

import { OfflineGuard } from "./OfflineGuard";
import { PlanLimitDialog } from "@/components/billing/PlanLimitDialog";
import { NewsletterPopup } from "@/components/newsletter/NewsletterPopup";

const FloatingChatWidget = dynamic(
  () => import("@/components/chat/FloatingChatWidget").then((mod) => mod.FloatingChatWidget),
  { ssr: false },
);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            // The site was away for a moment: ask again by itself. A clear "no" is not asked twice.
            refetchInterval: (q) => (q.state.status === "error" && !(q.state.error instanceof ApiError && q.state.error.status < 500) ? 5_000 : false),
          } },
      }),
  );
  return (
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <AuthProvider>
          <MotionProvider>
            {children}
            <FloatingChatWidget />
          </MotionProvider>
          <PageTracker />
          <OfflineGuard />
          <PlanLimitDialog />
          <NewsletterPopup />
          <AppToaster />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
