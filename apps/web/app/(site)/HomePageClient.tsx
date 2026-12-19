"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Search } from "lucide-react";
import { STUDY_LEVELS } from "@finders/shared";
import { api } from "@/lib/api";
import type { BlogPost, Scholarship } from "@/lib/types";
import { cleanCountry, cleanTitle, daysUntil } from "@/lib/scholarship";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";
import { GuideCard } from "@/components/guides/GuideCard";
import { BoardingPass } from "@/components/home/BoardingPass";
import { HeroGlobe } from "@/components/home/HeroGlobe";
import { SignupBand } from "@/components/home/SignupBand";
import { VideoSection } from "@/components/home/VideoSection";
import type { Video } from "@/lib/youtube";
import { cn } from "@/lib/cn";
import { SectionHeading } from "@/components/layout/PageHeader";
import { useNewsletterSubscribe } from "@/components/newsletter/NewsletterSignup";
import { useAuth } from "@/components/providers/auth-provider";
import { CardGridSkeleton, GuideCardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { FaqAccordion, type FaqItem } from "@/components/ui/faq-accordion";

const AdSlider = dynamic(() => import("@/components/ads/Ads").then((mod) => mod.AdSlider), { ssr: false });
const RichAdBanner = dynamic(() => import("@/components/ads/Ads").then((mod) => mod.RichAdBanner), { ssr: false });

// Every shortcut uses a real filter, so none of them opens an empty page.
const SHORTCUTS = [
  { label: "Fully funded", href: "/find?funding=full" },
  { label: "Closing in 3 months", href: "/find?deadlineMonths=3&sort=deadline" },
  { label: "Europe", href: "/find?region=Europe" },
  { label: "STEM", href: "/find?q=STEM" },
];

const BROWSE = [
  { label: "Undergraduate", note: "First degrees and bachelor's awards", href: "/find?level=Undergraduate" },
  { label: "Master's", note: "Taught and research master's funding", href: "/find?level=Masters" },
  { label: "PhD", note: "Doctoral positions and studentships", href: "/find?level=PhD" },
  { label: "Fellowships", note: "Professional and research fellowships", href: "/find?category=Fellowship" },
  { label: "Exchange programmes", note: "Semesters, internships, and summer schools", href: "/find?category=Exchange%20Program" },
  { label: "Fully funded", note: "Tuition and living costs both covered", href: "/find?funding=full" },
];

const PROMISES = [
  {
    title: "Official links, always free",
    body: "Every listing points to the sponsor's or university's own page. Apply links are never placed behind a paid plan.",
  },
  {
    title: "No application fees, ever",
    body: "Finders never charges you to apply. If a sponsor has a fee, you pay it on their site and nowhere else.",
  },
  {
    title: "Funding described honestly",
    body: "We say fully funded only when an award covers both tuition and living costs. Otherwise we show what the source states.",
  },
];

const HOME_FAQS: FaqItem[] = [
  {
    q: "Is Finders free to use?",
    a: "Yes. Searching the catalogue, opening official apply links, reading guides, and following creators is free. Create a free account to save a shortlist and track a handful of applications. Paid plans only raise those workspace limits when you are applying in volume. Apply links are never locked behind a paywall.",
  },
  {
    q: "How often are scholarships updated?",
    a: "New listings arrive continuously from public sources and from managers who publish on the platform. We colour-code deadlines so you can see what is still open, closing soon, or expired. Expired cards stay visible briefly so you can tell why a programme dropped off, then they are cleaned up.",
  },
  {
    q: "Can I trust the application links?",
    a: "Each card points at the sponsor or university site we recorded. Always land on that official domain before you upload documents or pay an application fee. Finders is not affiliated with the institutions listed and never collects application fees on their behalf. If a link looks wrong, skip the listing and tell us from the contact page.",
  },
  {
    q: "What does fully funded mean here?",
    a: "We mark a listing fully funded only when the award is described as covering both tuition and living costs. Some programmes cover tuition only, a stipend only, or a travel grant. Read the award line on the card, then confirm the official benefits list before you plan around it.",
  },
  {
    q: "How does the AI advisor work?",
    a: "The advisor answers in plain language and points back to live listings in the catalogue. It uses your profile and tracker when you are signed in. On Pro and Premium you can upload a resume so matches can take your background into account. Treat it as a research assistant, not as an official eligibility decision.",
  },
  {
    q: "Do I need to pay Finders to apply?",
    a: "No. Finders never charges an application fee for a scholarship. If a sponsor charges one, that fee is paid on their site, not here. A Finders plan only unlocks more advisor time and a larger workspace so you can track more applications at once.",
  },
  {
    q: "I represent a university. Can I post opportunities?",
    a: "Yes. Contact us to request a manager role. Managers publish scholarships and guides from the dashboard, keep listings current, and see follower counts. Students already searching Finders will see those programmes in Browse and on related cards.",
  },
];

/** Drops awards whose deadline has passed: a closed call is not worth featuring. */
function stillOpen(items: Scholarship[] | undefined, take: number) {
  return (items ?? []).filter((s) => (daysUntil(s.deadline) ?? 0) >= 0).slice(0, take);
}

const WORDS = ["degree", "master's", "PhD", "future"];
const IDEAS = ["Germany", "Computer science", "Chevening", "Fully funded PhD", "Medicine in Canada", "Erasmus Mundus"];

/** Cycles through a list on a timer; stays on the first item for people who prefer less motion. */
function useCycle(length: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % length), ms);
    return () => clearInterval(id);
  }, [length, ms]);
  return i;
}

export function HomePageClient({ videos }: { videos: Video[] }) {
  const router = useRouter();
  const { me } = useAuth();
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("");
  const word = useCycle(WORDS.length, 2600);
  const idea = useCycle(IDEAS.length, 3200);

  const stats = useQuery({
    queryKey: ["stats"],
    queryFn: () => api<{ total: number; fullyFunded: number; countries: number; views: number }>("/scholarships/stats"),
  });
  const closing = useQuery({
    queryKey: ["closing-soon", 10],
    queryFn: () => api<{ items: Scholarship[] }>("/scholarships?deadlineMonths=3&funding=full&sort=deadline&limit=10"),
  });
  const featured = useQuery({
    queryKey: ["featured"],
    queryFn: () => api<{ items: Scholarship[] }>("/scholarships?fullyFunded=true&sort=view_count&limit=24"),
  });
  const latest = useQuery({
    queryKey: ["latest"],
    queryFn: () => api<{ items: Scholarship[] }>("/scholarships?sort=created_at&limit=12"),
  });
  const blogs = useQuery({
    queryKey: ["home-blogs"],
    queryFn: () => api<{ items: BlogPost[] }>("/blogs?limit=3"),
  });
  const faqs = useQuery({
    queryKey: ["faqs"],
    queryFn: () => api<Array<{ id: string; question: string; answer: string }>>("/faqs?limit=20"),
  });
  const destinations = useQuery({
    queryKey: ["destinations"],
    queryFn: () =>
      api<Array<{ id: string; country: string; image_url: string | null; scholarship_count: number | null }>>(
        "/destinations?limit=8",
      ),
  });

  const faqItems = (() => {
    const seen = new Set(HOME_FAQS.map((item) => item.q.toLowerCase()));
    const extras = (faqs.data ?? [])
      .filter((item) => !seen.has(item.question.toLowerCase()))
      .map((item) => ({ q: item.question, a: item.answer }));
    return [...HOME_FAQS, ...extras];
  })();

  const featuredItems = stillOpen(featured.data?.items, 6);
  const latestItems = stillOpen(latest.data?.items, 6);

  // Every main request failed: the API is down or the visitor is offline. Say so,
  // instead of showing zeros and empty sections as if there were no scholarships.
  const unreachable = stats.isError && featured.isError && latest.isError;

  function search(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (level) p.set("level", level);
    const qs = p.toString();
    router.push(qs ? `/find?${qs}` : "/find");
  }

  return (
    <div>
      <section
        className="relative isolate overflow-hidden border-b border-border bg-canvas"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--mx", `${e.clientX - box.left}px`);
          e.currentTarget.style.setProperty("--my", `${e.clientY - box.top}px`);
        }}
      >
        <div aria-hidden className="hero-spot pointer-events-none absolute inset-0 -z-10 transition-[background-position] duration-300" />
        <div aria-hidden className="hero-aurora pointer-events-none absolute inset-0 -z-10">
          <span className="aurora-blob left-[52%] top-[-18%] size-[34rem] bg-primary/25" />
          <span className="aurora-blob -left-[6%] bottom-[-30%] size-[28rem] bg-[hsl(190_90%_55%/0.2)] [animation-delay:-6s]" />
          <span className="aurora-blob right-[-8%] top-[30%] size-[24rem] bg-[hsl(280_80%_65%/0.16)] [animation-delay:-11s]" />
        </div>
        {/* A white and blue airliner that crosses the hero right to left, leaves on the left and comes back in on the right. */}
        <div aria-hidden className="hero-flyer pointer-events-none absolute left-0 top-[7%] z-[1] motion-reduce:hidden">
          <svg viewBox="0 0 480 360" className="hero-flyer-body w-44 drop-shadow-[0_22px_14px_hsl(var(--foreground)/0.22)] sm:w-60">
            <defs>
              <linearGradient id="fl-body" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="0.6" stopColor="#f1f5fb" />
                <stop offset="1" stopColor="#c4d0e2" />
              </linearGradient>
              <linearGradient id="fl-wing" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="1" stopColor="#c9d4e6" />
              </linearGradient>
              <linearGradient id="fl-blue" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#3b8bff" />
                <stop offset="1" stopColor="#1442be" />
              </linearGradient>
              <linearGradient id="fl-eng" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffffff" />
                <stop offset="1" stopColor="#b9c6da" />
              </linearGradient>
            </defs>

            {/* Far side: stabiliser, wing, winglet and its two engines. */}
            <path d="M346 126L298 112L318 104L362 118Z" fill="#dbe4f1" stroke="#9fb0c8" strokeWidth="0.8" strokeLinejoin="round" />
            <path d="M172 186L146 82L178 74L254 160Z" fill="url(#fl-wing)" stroke="#9fb0c8" strokeWidth="0.9" strokeLinejoin="round" />
            <path d="M146 82L158 48L178 74Z" fill="url(#fl-blue)" />
            <g transform="translate(150 168) rotate(-18)">
              <rect x="-24" y="-10" width="50" height="20" rx="10" fill="url(#fl-eng)" stroke="#9fb0c8" strokeWidth="0.9" />
              <ellipse cx="-22" cy="0" rx="4.5" ry="9" fill="#26324a" />
            </g>
            <g transform="translate(192 150) rotate(-18)">
              <rect x="-22" y="-9" width="46" height="18" rx="9" fill="url(#fl-eng)" stroke="#9fb0c8" strokeWidth="0.9" />
              <ellipse cx="-20" cy="0" rx="4" ry="8" fill="#26324a" />
            </g>

            {/* Tail fin with the Finders mark. */}
            <path d="M318 138L330 50L364 62L388 128Z" fill="url(#fl-blue)" />
            <path d="M345 70L364 62L372 90L350 96Z" fill="#ffffff" opacity="0.18" />
            <circle cx="352" cy="100" r="9" fill="none" stroke="#fff" strokeWidth="2.6" />
            <path d="M358.5 106.5L365 113" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />

            {/* Fuselage, nose on the left. */}
            <path
              d="M14 232C30 205 70 190 120 176L330 128C352 121 372 118 384 120C392 122 394 130 386 136C370 142 345 150 320 158L130 226C90 240 50 252 30 250C18 248 12 240 14 232Z"
              fill="url(#fl-body)"
              stroke="#9fb0c8"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M24 240L326 143L322 152L32 249Z" fill="url(#fl-blue)" />
            <path d="M30 218C40 208 52 202 64 198L66 204C54 208 44 214 36 224Z" fill="#22304a" />
            <g fill="#26324a">
              {Array.from({ length: 18 }, (_, i) => (
                <ellipse key={i} cx={74 + i * 14} cy={214 - i * 4.6} rx="2.7" ry="3.3" transform={`rotate(-18 ${74 + i * 14} ${214 - i * 4.6})`} />
              ))}
            </g>
            <text transform="translate(86 200) rotate(-18)" fontFamily="Inter, Arial, sans-serif" fontSize="25" fontWeight="900" fontStyle="italic" letterSpacing="1" fill="#0f1c3a">
              FINDERS
            </text>

            {/* Near side: horizontal stabiliser, wing, wing tip and two engines. */}
            <path d="M332 152L442 170L432 181L348 162Z" fill="url(#fl-blue)" stroke="#1442be" strokeWidth="0.6" strokeLinejoin="round" />
            <path d="M150 226L466 324L438 336L300 206Z" fill="url(#fl-wing)" stroke="#9fb0c8" strokeWidth="1" strokeLinejoin="round" />
            <path d="M300 206L438 336L424 336L292 214Z" fill="url(#fl-blue)" opacity="0.9" />
            <path d="M440 318L472 322L464 332L440 336Z" fill="url(#fl-blue)" />
            <g transform="translate(212 268) rotate(16)">
              <rect x="-28" y="-13" width="58" height="26" rx="13" fill="url(#fl-eng)" stroke="#9fb0c8" strokeWidth="1" />
              <ellipse cx="-26" cy="0" rx="5.5" ry="12" fill="#26324a" />
            </g>
            <g transform="translate(296 300) rotate(16)">
              <rect x="-26" y="-12" width="54" height="24" rx="12" fill="url(#fl-eng)" stroke="#9fb0c8" strokeWidth="1" />
              <ellipse cx="-24" cy="0" rx="5" ry="11" fill="#26324a" />
            </g>
          </svg>
        </div>
        <div className="page-shell grid pb-10 pt-12 md:pt-16 lg:min-h-[600px] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:py-4">
          <div className="relative z-10 min-w-0">
            <h1 className="heading-hero">
              Find the scholarship that pays for your{" "}
              <span key={word} className="rot-word italic text-primary">
                {WORDS[word]}
              </span>
            </h1>
            <p className="lede mt-6 max-w-xl">
              Search funded programmes around the world, see exactly what each one covers, and apply on the sponsor&apos;s own site.
            </p>

            <form
              role="search"
              onSubmit={search}
              className="mt-9 flex flex-col gap-2 rounded-xl border border-input bg-card p-2 shadow-lg transition-[border-color] focus-within:border-primary sm:flex-row sm:items-center"
            >
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  aria-label="Search scholarships"
                  placeholder={`Try "${IDEAS[idea]}"`}
                  className="h-12 w-full bg-transparent pl-11 pr-3 text-base outline-none placeholder:text-muted-foreground/80"
                />
              </div>
              <div className="border-t border-border pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
                <CustomSelect
                  value={level}
                  onChange={setLevel}
                  fullWidth
                  options={[
                    { label: "Any level", value: "" },
                    ...STUDY_LEVELS.filter((l) => l !== "Any").map((l) => ({ label: l === "Masters" ? "Master's" : l, value: l })),
                  ]}
                  className="h-12 w-full sm:w-40"
                />
              </div>
              <Button type="submit" size="lg">
                Search
              </Button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className="text-muted-foreground">Popular:</span>
              {SHORTCUTS.map((s) => (
                <Link key={s.href} href={s.href} className="font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary">
                  {s.label}
                </Link>
              ))}
            </div>

            <BoardingPass className="mt-8" />
          </div>

          <div className="relative mx-auto mt-6 w-full max-w-[440px] lg:mt-0 lg:max-w-none">
            <HeroGlobe className="lg:-ml-[2%] lg:w-[112%] lg:max-w-none" />
            {closing.data?.items.slice(0, 2).map((s, i) => (
              <Link
                key={s.id}
                href={`/scholarship/${s.id}`}
                className={cn(
                  "hero-float absolute flex w-56 flex-col gap-1.5 rounded-xl border border-border bg-card p-3.5 shadow-xl transition-colors hover:border-primary sm:w-60",
                  ["left-0 top-[8%] lg:-left-[6%]", "right-0 top-[44%] max-sm:hidden lg:-right-[2%]"][i],
                )}
                style={{ animationDelay: `${i * -2.1}s` }}
              >
                <span className="flex items-center justify-between gap-2 text-[13px] text-muted-foreground">
                  <span className="flex min-w-0 items-center gap-2">
                    <CountryFlag country={s.country} className="h-3 w-4 shrink-0 rounded-[2px] object-cover" />
                    <span className="truncate">{cleanCountry(s.country) || "Global"}</span>
                  </span>
                  <DeadlineBadge deadline={s.deadline} />
                </span>
                <span className="line-clamp-2 text-sm font-semibold leading-snug">{cleanTitle(s.title)}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {closing.data && closing.data.items.length > 5 && (
        <section aria-label="Fully funded, closing soon" className="flex items-stretch border-b border-border bg-background">
          <Link
            href="/find?deadlineMonths=3&sort=deadline&funding=full"
            className="relative z-10 flex shrink-0 items-center bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover sm:px-6"
          >
            Closing soon
          </Link>
          <div className="ticker min-w-0 flex-1 overflow-hidden">
            <div className="ticker-track flex w-max">
              {[0, 1].map((copy) => (
                <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
                  {closing.data.items.map((s) => (
                    <li key={s.id} className="border-r border-border">
                      <Link href={`/scholarship/${s.id}`} tabIndex={copy === 1 ? -1 : undefined} className="flex h-14 items-center gap-3 px-5 text-sm font-medium transition-colors hover:bg-muted">
                        <CountryFlag country={s.country} className="h-3 w-4 shrink-0 rounded-[2px] object-cover" />
                        <span className="max-w-72 truncate">{cleanTitle(s.title)}</span>
                        <DeadlineBadge deadline={s.deadline} />
                      </Link>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </section>
      )}

      {unreachable && (
        <section className="page-shell pt-8">
          <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-amber/40 bg-amber/10 px-5 py-4 text-sm text-amber sm:flex-row sm:items-center sm:justify-between">
            <p>
              <span className="font-semibold">We can&apos;t reach the server right now.</span> Scholarships and guides will appear once the
              connection is back.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void stats.refetch();
                void closing.refetch();
                void featured.refetch();
                void latest.refetch();
                void blogs.refetch();
              }}
            >
              Try again
            </Button>
          </div>
        </section>
      )}

      {!stats.isError && (
        <section aria-label="Catalogue size" className="border-b border-border">
          <dl className="page-shell grid grid-cols-3 divide-x divide-border">
            {[
              ["Scholarships", stats.data?.total],
              ["Fully funded", stats.data?.fullyFunded],
              ["Countries", stats.data?.countries],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex flex-col-reverse px-4 py-7 first:pl-0 sm:px-8 md:flex-row-reverse md:items-baseline md:justify-end md:gap-3">
                <dt className="text-[13px] text-muted-foreground sm:text-[15px]">{label}</dt>
                <dd className="font-serif text-3xl font-medium tabular-nums tracking-tight sm:text-4xl">
                  {value == null ? <Skeleton className="h-9 w-16" /> : Number(value).toLocaleString("en-US")}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-label="Promoted" className="page-shell pt-10 empty:hidden md:pt-14">
        <AdSlider placement="home-hero" large />
      </section>

      {(featured.isLoading || featuredItems.length > 0) && (
        <section className="page-shell py-16 md:py-20">
          <SectionHeading
            title="Most viewed, fully funded"
            description="The open awards other applicants look at most."
            href="/find?funding=full&sort=view_count"
          />
          {featured.isLoading ? (
            <CardGridSkeleton count={6} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {featuredItems.map((s) => (
                <ScholarshipCard key={s.id} item={s} className="max-sm:nth-[n+4]:hidden" />
              ))}
            </div>
          )}
        </section>
      )}

      <section className="bg-band text-band-foreground">
        <div className="page-shell py-16 md:py-24">
          <h2 className="heading-section max-w-2xl">What you can count on from us</h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-12">
            {PROMISES.map((p) => (
              <div key={p.title} className="border-t border-band-border pt-6">
                <h3 className="text-lg font-semibold">{p.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-band-muted">{p.body}</p>
              </div>
            ))}
          </div>
          <Link href="/about" className="group mt-10 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
            How Finders works
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      <section className="page-shell py-16 md:py-24">
        <SectionHeading title="Browse by what you need" href="/find" linkLabel="Open the full catalogue" />
        <ul className="grid gap-x-10 border-t border-border md:grid-cols-2">
          {BROWSE.map((b) => (
            <li key={b.label} className="border-b border-border">
              <Link href={b.href} className="group flex items-center justify-between gap-4 py-5">
                <span>
                  <span className="block text-lg font-semibold tracking-[-0.01em] transition-colors group-hover:text-primary">{b.label}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{b.note}</span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
              </Link>
            </li>
          ))}
        </ul>
        {destinations.data?.length ? (
          <div className="mt-12">
            <h3 className="text-base font-semibold">Popular countries</h3>
            <ul className="mt-4 flex flex-wrap gap-2.5">
              {destinations.data.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/find?country=${encodeURIComponent(d.country)}`}
                    className="inline-flex items-center gap-2.5 rounded-lg border border-input px-4 py-2.5 text-sm font-medium transition-colors hover:border-foreground/40 hover:bg-muted"
                  >
                    <CountryFlag country={d.country} className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover" />
                    {d.country}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {(latest.isLoading || latestItems.length > 0) && (
        <section className="border-y border-border bg-canvas">
          <div className="page-shell py-16 md:py-24">
            <SectionHeading title="Recently added" description="New listings as they reach the catalogue." href="/find" />
            {latest.isLoading ? (
              <CardGridSkeleton count={6} />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {latestItems.map((s) => (
                  <ScholarshipCard key={s.id} item={s} className="max-sm:nth-[n+4]:hidden" />
                ))}
              </div>
            )}
            <div className="mt-10 empty:hidden">
              <RichAdBanner placement="home-after-latest" />
            </div>
          </div>
        </section>
      )}

      {(blogs.isLoading || blogs.data?.items.length) ? (
        <section className="border-t border-border">
          <div className="page-shell py-16 md:py-24">
            <SectionHeading
              title="Guides for a stronger application"
              description="Writing essays, preparing for interviews, and budgeting for life abroad."
              href="/guides"
              linkLabel="All guides"
            />
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {blogs.isLoading
                ? Array.from({ length: 3 }).map((_, i) => <GuideCardSkeleton key={i} />)
                : blogs.data?.items.map((b) => <GuideCard key={b.id} post={b} />)}
            </div>
          </div>
        </section>
      ) : null}

      <VideoSection videos={videos} />

      <section className="border-t border-border">
        <div className="page-shell py-16 md:py-24">
          <FaqAccordion
            title="Questions, answered"
            description={
              <>
                Something else on your mind?{" "}
                <Link href="/contact" className="font-medium text-primary underline-offset-4 hover:underline">
                  Write to us
                </Link>
                .
              </>
            }
            items={faqItems}
          />
        </div>
      </section>

      <SignupBand signedIn={Boolean(me)} examples={featuredItems} />
      <NewsletterBand />
    </div>
  );
}

function NewsletterBand() {
  const { email, setEmail, busy, done, subscribe } = useNewsletterSubscribe();
  return (
    <section className="border-t border-border bg-canvas">
      <div className="page-shell grid gap-8 py-16 md:py-20 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <h2 className="heading-section">New scholarships, once a week</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            A short email with new awards and the deadlines coming up. Unsubscribe whenever you like.
          </p>
        </div>
        {done ? (
          <p role="status" className="flex items-center gap-2 text-base font-medium text-emerald">
            <CheckCircle2 className="size-5" /> You&apos;re subscribed. Watch your inbox.
          </p>
        ) : (
          <div>
            <form onSubmit={subscribe} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                autoComplete="email"
                aria-label="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="h-12 min-w-0 flex-1 rounded-lg border border-input bg-card px-4 text-base outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 focus:border-primary focus:ring-3 focus:ring-primary/15"
              />
              <Button type="submit" size="lg" disabled={busy}>
                {busy ? "Subscribing…" : "Subscribe"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
