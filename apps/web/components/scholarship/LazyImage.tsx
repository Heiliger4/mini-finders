"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { optimizeCoverUrl, stockCover } from "@/lib/cover";

function isOptimizable(src: string) {
  try {
    const host = new URL(src).hostname;
    return (
      host === "images.unsplash.com" ||
      host === "flagcdn.com" ||
      host.endsWith(".r2.dev") ||
      host.endsWith(".googleusercontent.com")
    );
  } catch {
    return false;
  }
}

export function LazyImage({
  src,
  alt,
  className,
  fallbackId,
  sizes,
  priority = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackId?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [current, setCurrent] = useState(src || null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrent(src || null);
    setFailed(false);
  }, [src]);

  if (!current || failed) {
    return <div className={cn("h-full w-full bg-gradient-to-br from-primary/25 via-muted to-gold/20", className)} />;
  }

  const optimized = optimizeCoverUrl(current);
  // A dead link (for example a photo removed from Unsplash) first falls back to one of our
  // stock covers, and only shows the plain gradient if that fails too.
  const handleError = () => {
    const backup = fallbackId ? stockCover(fallbackId) : null;
    if (backup && current !== backup) setCurrent(backup);
    else setFailed(true);
  };

  if (isOptimizable(optimized)) {
    return (
      <span
        className={cn(
          "block overflow-hidden",
          className?.includes("absolute") ? className : cn("relative h-full w-full", className),
        )}
      >
        <Image
          src={optimized}
          alt={alt}
          fill
          sizes={sizes ?? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
          className="object-cover"
          priority={priority}
          quality={70}
          onError={handleError}
        />
      </span>
    );
  }

  return (
    <img
      src={optimized}
      alt={alt}
      width={800}
      height={520}
      className={cn("h-full w-full object-cover", className)}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      sizes={sizes}
      onError={handleError}
    />
  );
}
