"use client";

import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";

export function DashboardFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      {children}
    </div>
  );
}
