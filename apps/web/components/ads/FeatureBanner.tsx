"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, sessionId } from "@/lib/api";
import type { Ad } from "@/lib/types";
import { usePathname } from "@/lib/navigation";
import { m as motion, AnimatePresence } from "framer-motion";

const FALLBACK = {
  title: "Write a story they cannot ignore",
  description: "Essays, interviews, and fully funded shortlists, all in one search.",
  image:
    "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1600&q=80",
};

export function FeatureBanner({ placement }: { placement: string }) {
  const { data = [] } = useQuery({
    queryKey: ["ads", placement],
    queryFn: () => api<Ad[]>(`/ads?placement=${placement}`),
  });
  const path = usePathname();
  const [i, setI] = useState(0);
  const slides = data.length
    ? data
    : [{ id: "fallback", ...FALLBACK, link_url: "/guides", image_url: FALLBACK.image, active: true, placement, phone: null, email: null }];
  const ad = slides[i];

  useEffect(() => {
    if (ad?.id && ad.id !== "fallback") {
      void api(`/ads/${ad.id}/events`, {
        method: "POST",
        body: JSON.stringify({ eventType: "impression", sessionId: sessionId(), pagePath: path }),
      }).catch(() => {});
    }
  }, [ad, path]);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 5200);
    return () => clearInterval(t);
  }, [slides.length]);

  if (!ad) return null;
  const href = ad.link_url || "/guides";
  const img = ad.image_url || FALLBACK.image;

  return (
    <a
      href={href}
      className="relative block overflow-hidden rounded-2xl border border-border shadow-sm"
    >
      <AnimatePresence mode="wait">
        <motion.img
          key={ad.id}
          src={img}
          alt={ad.title}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="aspect-[16/5] w-full object-cover sm:aspect-[16/4]"
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6">
        <p className="font-display text-lg font-bold sm:text-2xl">{ad.title}</p>
        {ad.description && <p className="mt-1 max-w-xl text-sm text-white/80">{ad.description}</p>}
      </div>
      {slides.length > 1 && (
        <div className="absolute bottom-3 right-3 flex gap-1.5">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setI(idx);
              }}
              className={`h-1.5 rounded-full transition ${idx === i ? "w-6 bg-white" : "w-1.5 bg-white/40"}`}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </a>
  );
}
