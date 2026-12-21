"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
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

/** Rotating ad. `large` is the wide banner used high on the home page. */
export function AdSlider({ placement, large = false }: { placement: string; large?: boolean }) {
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
    const t = setInterval(() => setI((n) => (n + 1) % data.length), 7000);
    return () => clearInterval(t);
  }, [data.length]);

  if (!ad) return null;
  if (large) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-band-border bg-band text-band-foreground">
        <a href={ad.link_url || "#"} onClick={() => track(ad.id, "click", path)} className="group grid sm:grid-cols-[1.1fr_1fr]">
          <span className="order-2 flex flex-col items-start justify-center p-6 sm:order-1 sm:p-10 lg:p-12">
            <span className="text-[13px] text-band-muted">Promoted</span>
            <span className="mt-2 text-balance font-serif text-[1.625rem] font-medium leading-tight tracking-[-0.015em] sm:text-3xl lg:text-4xl">{ad.title}</span>
            {ad.description && <span className="mt-3 max-w-md text-[15px] leading-relaxed text-band-muted">{ad.description}</span>}
            <span className="mt-6 inline-flex items-center gap-2 text-[15px] font-semibold text-primary underline-offset-4 group-hover:underline">
              Learn more <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </span>
          {ad.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img decoding="async" src={ad.image_url} alt="" className="order-1 h-48 w-full object-cover sm:order-2 sm:h-full sm:max-h-80 sm:min-h-64" />
          )}
        </a>
        {data.length > 1 && (
          <div className="absolute bottom-4 right-4 flex gap-1 rounded-full bg-black/45 px-2 py-1">
            {data.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setI(idx)}
                aria-label={`Show promotion ${idx + 1} of ${data.length}`}
                aria-current={idx === i}
                className="grid h-5 cursor-pointer place-items-center px-1"
              >
                <span className={`block h-1.5 rounded-full transition-[width] ${idx === i ? "w-5 bg-white" : "w-1.5 bg-white/55"}`} />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <AdStrip ad={ad} onClick={() => track(ad.id, "click", path)}>
      {data.length > 1 && (
        <span className="mt-4 flex gap-1.5" aria-hidden>
          {data.map((_, idx) => (
            <span key={idx} className={`h-0.5 w-5 ${idx === i ? "bg-foreground" : "bg-border"}`} />
          ))}
        </span>
      )}
    </AdStrip>
  );
}

/** One quiet horizontal placement, shared by every wide ad slot. */
export function AdStrip({ ad, onClick, children }: { ad: Ad; onClick: () => void; children?: React.ReactNode }) {
  return (
    <a
      href={ad.link_url || "#"}
      onClick={onClick}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/25 sm:flex-row sm:items-stretch"
    >
      {ad.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img loading="lazy" decoding="async" src={ad.image_url} alt="" className="h-40 w-full shrink-0 object-cover sm:h-auto sm:min-h-32 sm:w-56" />
      )}
      <span className="flex flex-1 items-center gap-6 p-5 sm:px-7">
        <span className="block flex-1">
          <span className="block text-xs text-muted-foreground">Promoted</span>
          <span className="mt-1 block text-lg font-semibold tracking-[-0.01em] text-foreground">{ad.title}</span>
          {ad.description && <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{ad.description}</span>}
          {(ad.phone || ad.email) && (
            <span className="mt-2 block text-xs text-muted-foreground">{[ad.phone, ad.email].filter(Boolean).join(" · ")}</span>
          )}
          {children}
        </span>
        <ArrowRight className="hidden size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-foreground sm:block" />
      </span>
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
  return <AdStrip ad={ad} onClick={() => track(ad.id, "click", path)} />;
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
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-canvas transition-colors hover:border-foreground/25"
    >
      {ad.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img loading="lazy" decoding="async" src={ad.image_url} alt="" className="aspect-[16/8] w-full object-cover" />
      )}
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-muted-foreground">Promoted</p>
        <p className="mt-2 text-[17px] font-semibold leading-snug tracking-[-0.01em]">{ad.title}</p>
        {ad.description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{ad.description}</p>}
        <p className="mt-auto pt-5 text-sm font-semibold text-primary underline-offset-4 group-hover:underline">Learn more</p>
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
      className="block overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/25"
    >
      {ad.image_url && <img loading="lazy" decoding="async" src={ad.image_url} alt={ad.title} className="max-h-52 md:max-h-60 w-full object-cover" />}
      <div className="p-4"><p className="text-xs text-muted-foreground">Promoted</p><p className="mt-1 text-sm font-semibold">{ad.title}</p></div>
    </a>
  );
}
