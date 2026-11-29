"use client";

import { LazyMotion } from "framer-motion";

const loadFeatures = () => import("@/lib/motion-features").then((mod) => mod.default);

// Components import `m` (aliased as `motion`) instead of the full `motion`
// component, so pages ship only a small animation shell. The engine itself is
// fetched here, once, after hydration.
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <LazyMotion features={loadFeatures}>{children}</LazyMotion>;
}
