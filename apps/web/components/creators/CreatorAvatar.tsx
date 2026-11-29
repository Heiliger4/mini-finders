"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

// A creator's profile picture, or their initial when they have none (or it fails to load).
export function CreatorAvatar({
  name,
  src,
  className,
}: {
  name?: string | null;
  src?: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const base = "grid shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-primary/20 shadow-sm";
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={name ?? ""} onError={() => setFailed(true)} className={cn(base, "object-cover", className)} />
    );
  }
  return (
    <div className={cn(base, "bg-gradient-to-br from-primary/20 to-primary/5 font-extrabold text-primary", className)}>
      {name?.[0]?.toUpperCase() ?? "M"}
    </div>
  );
}
