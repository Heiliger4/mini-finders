"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, sessionId } from "@/lib/api";
import type { Ad } from "@/lib/types";
import { usePathname } from "@/lib/navigation";

function useAds(placement: string) {
  return useQuery({
    queryKey: ["ads", placement],
    queryFn: () => api<Ad[]>(`/ads?placement=${placement}`),
  });
}

function track(adId: string, eventType: "impression" | "click", path: string) {
  void api(`/ads/${adId}/events`, {
    method: "POST",
    body: JSON.stringify({ eventType, sessionId: sessionId(), pagePath: path }),
  }).catch(() => {});
}

export function AdSlider({ placement }: { placement: string }) {
  const { data = [] } = useAds(placement);
  const path = usePathname();
  const [i, setI] = useState(0);
  const ad = data[i];

  useEffect(() => {
    if (!ad) return;
    track(ad.id, "impression", path);
  }, [ad, path]);

  useEffect(() => {
    if (data.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % data.length), 4000);
    return () => clearInterval(t);
  }, [data.length]);

  if (!ad) return null;
  return (
    <a
      href={ad.link_url || "#"}
      onClick={() => track(ad.id, "click", path)}
      className="relative block overflow-hidden rounded-2xl border border-border bg-muted"
    >
      {ad.image_url && (
        <img loading="lazy" decoding="async" src={ad.image_url} alt={ad.title} className="aspect-[16/7] w-full object-cover" />
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 p-4 text-white">
        <p className="font-display font-bold">{ad.title}</p>
        {ad.description && <p className="text-sm opacity-90">{ad.description}</p>}
      </div>
      {data.length > 1 && (
        <div className="absolute bottom-3 right-3 flex gap-1">
          {data.map((_, idx) => (
            <span
              key={idx}
              className={`size-1.5 rounded-full ${idx === i ? "bg-white" : "bg-white/40"}`}
            />
          ))}
        </div>
      )}
    </a>
  );
}

export function RichAdBanner({ placement }: { placement: string }) {
  const { data = [] } = useAds(placement);
  const path = usePathname();
  const ad = data[0];
  useEffect(() => {
    if (ad) track(ad.id, "impression", path);
  }, [ad, path]);
  if (!ad) return null;
  return (
    <a
      href={ad.link_url || "#"}
      onClick={() => track(ad.id, "click", path)}
      className="group relative flex flex-col overflow-hidden rounded-[2.5rem] border border-border/40 bg-card/40 p-3 shadow-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:bg-card hover:shadow-xl hover:shadow-primary/5 md:flex-row md:items-center md:gap-6"
    >
      {ad.image_url && (
        <div className="relative h-48 w-full shrink-0 overflow-hidden rounded-[2rem] md:h-40 md:w-64">
          <img loading="lazy" decoding="async" src={ad.image_url} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </div>
      )}
      <div className="flex-1 px-4 py-4 md:px-0 md:py-2">
        <div className="mb-2.5 inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary ring-1 ring-primary/20">
          Featured
        </div>
        <p className="font-display text-xl font-bold transition-colors group-hover:text-primary md:text-2xl">{ad.title}</p>
        {ad.description && <p className="mt-2 text-sm leading-relaxed text-muted-foreground md:text-base">{ad.description}</p>}
        {(ad.phone || ad.email) && (
          <p className="mt-4 text-xs font-medium text-muted-foreground">
            {[ad.phone, ad.email].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
      <div className="hidden pr-6 md:block">
        <div className="flex size-14 items-center justify-center rounded-full bg-primary/5 text-primary transition-all duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground group-active:scale-95">
          <svg className="size-6 transition-transform duration-300 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </a>
  );
}

export function CardAd({ placement }: { placement: string }) {
  const { data = [] } = useAds(placement);
  const path = usePathname();
  const ad = data[0];
  useEffect(() => {
    if (ad) track(ad.id, "impression", path);
  }, [ad, path]);
  if (!ad) return null;
  return (
    <a
      href={ad.link_url || "#"}
      onClick={() => track(ad.id, "click", path)}
      className="listing-card group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-primary/30 bg-card ring-1 ring-primary/15"
    >
      <div className="relative h-[232px] overflow-hidden bg-primary/10 sm:h-[248px]">
        {ad.image_url ? (
          <img loading="lazy" decoding="async" src={ad.image_url} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/30 to-gold/20" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-primary px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-primary-foreground">
          Sponsored
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Partner placement</p>
        <p className="mt-1.5 font-display text-[17px] font-bold leading-snug">{ad.title}</p>
        {ad.description && <p className="mt-2 line-clamp-3 text-sm leading-5 text-muted-foreground">{ad.description}</p>}
        <div className="mt-auto pt-4 flex items-center text-sm font-semibold text-primary transition-colors duration-300 group-hover:text-primary-hover">
          Learn more <span className="ml-1 inline-block transition-transform duration-300 group-hover:translate-x-1.5">→</span>
        </div>
      </div>
    </a>
  );
}

export function AdBanner({ placement = "sidebar" }: { placement?: string }) {
  const { data = [] } = useAds(placement);
  const path = usePathname();
  const ad = data[Math.floor(Math.random() * Math.max(data.length, 1))];
  useEffect(() => {
    if (ad) track(ad.id, "impression", path);
  }, [ad, path]);
  if (!ad) return null;
  return (
    <a
      href={ad.link_url || "#"}
      onClick={() => track(ad.id, "click", path)}
      className="block overflow-hidden rounded-2xl border border-border"
    >
      {ad.image_url && <img loading="lazy" decoding="async" src={ad.image_url} alt={ad.title} className="max-h-52 md:max-h-60 w-full object-cover" />}
      <div className="p-3 text-sm font-semibold">{ad.title}</div>
    </a>
  );
}
