import { Navbar } from "@/components/layout/Navbar";
import { Suspense } from "react";
import { ParticleLoader } from "@/components/ui/particle-loader";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Suspense fallback={<ParticleLoader label="Opening your workspace" />}>
        {children}
      </Suspense>
    </div>
  );
}
