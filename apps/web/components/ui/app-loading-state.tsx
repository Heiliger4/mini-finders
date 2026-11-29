"use client";

import { Sparkles, Layers, Compass, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export function AppLoadingState({
  title = "Loading Finders DS...",
  description = "Synchronizing live workspace, catalogues, and tracking databases.",
  className,
  compact = false,
}: {
  title?: string;
  description?: string;
  className?: string;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className={cn("flex items-center justify-center gap-3 p-4 text-muted-foreground", className)}>
        <div className="relative flex size-6 items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
          <Compass className="size-3 text-primary animate-pulse" />
        </div>
        <span className="text-xs font-bold text-foreground">{title}</span>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center justify-center py-16 px-4 text-center space-y-5 animate-in fade-in duration-300", className)}>
      <div className="relative flex size-20 items-center justify-center">
        {/* Ambient background glow orb */}
        <div className="absolute inset-0 rounded-full bg-primary/25 blur-2xl animate-pulse" />
        
        {/* Outer glowing orbital spinner */}
        <div className="absolute inset-0 rounded-3xl border-2 border-primary/20 border-t-primary border-r-emerald-400 animate-spin duration-1000" />
        
        {/* Counter-rotating inner ring */}
        <div className="absolute inset-2 rounded-2xl border-2 border-dashed border-primary/40 border-b-primary animate-[spin_3s_linear_infinite_reverse]" />

        {/* Glassmorphic center card */}
        <div className="grid size-12 place-items-center rounded-2xl bg-card/80 border border-primary/40 text-primary shadow-xl shadow-primary/20 backdrop-blur-xl transition-all duration-300">
          <Layers className="size-6 text-primary animate-pulse" />
        </div>

        {/* Orbiting micro sparkle tag */}
        <div className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground shadow-md animate-bounce">
          <Sparkles className="size-3" />
        </div>
      </div>

      <div className="space-y-1.5 max-w-sm">
        <h4 className="font-display text-base font-extrabold text-foreground tracking-tight flex items-center justify-center gap-2">
          <span>{title}</span>
        </h4>
        <p className="text-xs text-muted-foreground leading-relaxed font-medium">{description}</p>
      </div>
    </div>
  );
}


