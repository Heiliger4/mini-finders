import type { Metadata } from "next";
import { Suspense } from "react";
import { ParticleLoader } from "@/components/ui/particle-loader";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Suspense fallback={<ParticleLoader label="Opening your workspace" />}>
        {children}
      </Suspense>
    </div>
  );
}
