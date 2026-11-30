"use client";

import { stockCover } from "@/lib/cover";
import { markNewsletterSubscribed } from "@/components/newsletter/NewsletterPopup";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, m as motion } from "framer-motion";
import { ArrowRight, GraduationCap, MapPin, Search, Sparkles, Wallet, CheckCircle2, CreditCard, BookOpen, Microscope, FlaskConical, Medal, Globe2, Mail, Check, Send, Building2, X } from "lucide-react";
import { toast } from "sonner";
import { HOME_CATEGORIES, HOME_POPULAR_TAGS } from "@finders/shared";
import { api } from "@/lib/api";
import type { BlogPost, Scholarship } from "@/lib/types";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { BrandMark } from "@/components/brand/Wordmark";
import { CardGridSkeleton, GuideCardSkeleton, Skeleton, StatRowSkeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/providers/auth-provider";
import { useState } from "react";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { FaqAccordion, type FaqItem } from "@/components/ui/faq-accordion";
import { LazyImage } from "@/components/scholarship/LazyImage";
import { destinationCover } from "@/lib/cover";

const AdSlider = dynamic(() => import("@/components/ads/Ads").then((mod) => mod.AdSlider), { ssr: false });
const RichAdBanner = dynamic(() => import("@/components/ads/Ads").then((mod) => mod.RichAdBanner), { ssr: false });

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  "Undergraduate": <BookOpen className="size-5" />,
  "Masters": <GraduationCap className="size-5" />,
  "PhD": <Microscope className="size-5" />,
  "Research Grants": <FlaskConical className="size-5" />,
  "Fellowship": <Medal className="size-5" />,
  "Exchange Program": <Globe2 className="size-5" />,
};

const fade = { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true } };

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
    a: "We mark a listing fully funded only when the award is described as covering both tuition and living costs. Some programmes cover tuition only, a stipend only, or a travel grant. Read the benefits line on the card, then confirm the official benefits list before you plan around it.",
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
    a: "Yes. Email us to request a manager role. Managers publish scholarships and guides from the dashboard, keep listings current, and see follower counts. Students already searching Finders will see those programmes in Browse and on related cards.",
  },
];

export function HomePageClient() {
  const router = useRouter();
  const { me } = useAuth();
  const [q, setQ] = useState("");
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);

  const stats = useQuery({ queryKey: ["stats"], queryFn: () => api<{ total: number; fullyFunded: number; countries: number; views: number }>("/scholarships/stats") });
  const featured = useQuery({
    queryKey: ["featured"],
    queryFn: () => api<{ items: Scholarship[] }>("/scholarships?fullyFunded=true&sort=view_count&limit=9"),
  });
  const latest = useQuery({
    queryKey: ["latest"],
    queryFn: () => api<{ items: Scholarship[] }>("/scholarships?sort=created_at&limit=9"),
  });
  const blogs = useQuery({
    queryKey: ["home-blogs"],
    queryFn: () => api<{ items: BlogPost[] }>("/blogs?limit=4"),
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

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    setIsSubscribing(true);
    try {
      const res = await api<{ ok: boolean; message?: string }>("/newsletter/subscribe", {
        method: "POST",
        body: JSON.stringify({ email: targetEmail }),
      });
      if (res.ok) {
        setSubscribed(true);
        markNewsletterSubscribed();
        toast.success(res.message || "Successfully subscribed to Finders scholarship updates!");

        // Fire stylized multi-burst confetti celebration
        launchStylizedConfetti();
      } else {
        toast.error("Failed to subscribe. Please try again.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to subscribe to newsletter");
    } finally {
      setIsSubscribing(false);
    }
  }

  async function launchStylizedConfetti() {
    try {
      const { default: confetti } = await import("canvas-confetti");
      const colors = ["#10b981", "#3b82f6", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#ffd700", "#ff4500", "#a855f7"];

      // Massive, high-density fast classic confetti celebration (850 total particles)
      confetti({
        particleCount: 300,
        spread: 110,
        startVelocity: 95,
        ticks: 220,
        gravity: 1.3,
        decay: 0.93,
        scalar: 1.2,
        colors,
        origin: { y: 0.65 },
        zIndex: 9999,
      });

      confetti({
        particleCount: 200,
        angle: 55,
        spread: 90,
        startVelocity: 90,
        ticks: 220,
        gravity: 1.3,
        decay: 0.93,
        scalar: 1.2,
        colors,
        origin: { x: 0.05, y: 0.65 },
        zIndex: 9999,
      });

      confetti({
        particleCount: 200,
        angle: 125,
        spread: 90,
        startVelocity: 90,
        ticks: 220,
        gravity: 1.3,
        decay: 0.93,
        scalar: 1.2,
        colors,
        origin: { x: 0.95, y: 0.65 },
        zIndex: 9999,
      });

      setTimeout(() => {
        confetti({
          particleCount: 150,
          spread: 140,
          startVelocity: 75,
          ticks: 200,
          gravity: 1.3,
          decay: 0.93,
          scalar: 1.1,
          colors,
          origin: { y: 0.45 },
          zIndex: 9999,
        });
      }, 100);
    } catch {
      /* ignore */
    }
  }

  // Every main request failed: the API is down or the visitor is offline. Say so,
  // instead of showing zeros and empty sections as if there were no scholarships.
  const unreachable = stats.isError && featured.isError && latest.isError;

  return (
    <div>
      <section className="relative overflow-x-clip">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-28 -top-32 size-[30rem] rounded-full bg-primary/15 blur-2xl" />
          <div className="absolute -right-20 top-8 size-[24rem] rounded-full bg-sky-400/15 blur-2xl" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_hsl(var(--primary)/0.16),_transparent_58%)]" />
          
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
        </div>

        <div className="page-shell relative py-16 md:py-24">
          <motion.div {...fade} className="mx-auto max-w-3xl text-center">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary-soft px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary shadow-sm">
              <Sparkles className="size-3.5" /> Scholarship discovery
            </p>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground md:text-6xl md:leading-[1.05]">
              Find scholarships that fit your future
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
              Discover opportunities, track applications, and use AI to organize your study journey.
            </p>
            <motion.form
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="group relative mx-auto mt-7 sm:mt-9 flex w-full max-w-4xl items-center rounded-full border border-border/80 bg-card/85 p-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-xl transition-all duration-300 focus-within:-translate-y-0.5 focus-within:border-primary/60 focus-within:shadow-[0_12px_40px_hsl(var(--primary)/0.22)] focus-within:ring-4 focus-within:ring-primary/10 sm:p-2"
              onSubmit={(e) => {
                e.preventDefault();
                router.push(`/find?q=${encodeURIComponent(q)}`);
              }}
            >
              <div className="relative flex min-w-0 flex-1 items-center">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground/70 transition-all duration-300 group-focus-within:scale-110 group-focus-within:text-primary sm:size-5" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search title, country, or field"
                  className="h-12 w-full rounded-full border-0 bg-transparent pl-11 pr-24 text-xs text-foreground placeholder:text-muted-foreground shadow-none outline-none focus:ring-0 sm:h-14 sm:pl-12 sm:pr-8 sm:text-base"
                />
                <AnimatePresence>
                  {q && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }}
                      type="button"
                      onClick={() => setQ("")}
                      className="absolute right-22 top-1/2 -translate-y-1/2 grid size-6 place-items-center rounded-full bg-muted/80 text-muted-foreground transition-all hover:bg-foreground/15 hover:text-foreground cursor-pointer sm:right-4"
                      aria-label="Clear search query"
                    >
                      <X className="size-3.5" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }} className="absolute right-1.5 top-1/2 -translate-y-1/2 sm:relative sm:right-auto sm:top-auto sm:translate-y-0">
                <Button
                  type="submit"
                  size="lg"
                  className="h-9.5 rounded-full px-5 text-xs font-bold shadow-md shadow-primary/20 transition-all duration-300 active:scale-95 sm:h-14 sm:px-8 sm:text-base cursor-pointer"
                >
                  Search
                </Button>
              </motion.div>
            </motion.form>
            <div className="mt-5 flex w-full max-w-sm mx-auto items-center justify-center gap-2.5 sm:max-w-none sm:mt-6 sm:gap-3">
              <Link href={me ? "/dashboard" : "/auth"} className="flex-1 sm:flex-none">
                <Button className="h-10.5 w-full shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-bold shadow-md shadow-primary/20 transition-transform active:scale-95 sm:h-11 sm:w-auto sm:px-6 sm:text-sm">
                  {me ? "Open dashboard" : "Get started"}
                </Button>
              </Link>
              <Link href="/find" className="flex-1 sm:flex-none">
                <Button variant="outline" className="h-10.5 w-full shrink-0 whitespace-nowrap rounded-full bg-card/70 px-4 font-bold backdrop-blur transition-transform active:scale-95 text-xs sm:text-sm">
                  <span className="sm:hidden">Explore all</span>
                  <span className="hidden sm:inline">Explore scholarships</span>
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-2.5 sm:gap-3">
              {HOME_POPULAR_TAGS.map((tag) => (
                <Link
                  key={tag}
                  href={`/find?q=${encodeURIComponent(tag)}`}
                  className="cursor-pointer rounded-full border border-primary/15 bg-card/70 px-3.5 py-1.5 text-xs font-semibold text-muted-foreground shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:border-primary/40 hover:bg-primary/10 hover:text-primary hover:shadow-md active:scale-95 sm:px-4 sm:py-2"
                >
                  {tag}
                </Link>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {unreachable && (
        <section className="page-shell pb-6">
          <div
            role="alert"
            className="flex flex-col items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between dark:text-amber-200"
          >
            <p>
              <span className="font-semibold">We can&apos;t reach the server right now.</span> Scholarships and guides will appear once the
              connection is back.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 rounded-xl"
              onClick={() => {
                void stats.refetch();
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

      <section className="page-shell pb-12">
        {stats.isLoading ? (
          <StatRowSkeleton />
        ) : stats.isError ? null : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              label: "Scholarships",
              value: stats.data?.total ?? 0,
              icon: GraduationCap,
              bgGrad: "from-blue-500/10 to-cyan-500/5",
              glow: "bg-blue-500",
              iconColor: "text-blue-500",
            },
            {
              label: "Countries",
              value: stats.data?.countries ?? 0,
              icon: MapPin,
              bgGrad: "from-primary/10 to-primary/5",
              glow: "bg-primary",
              iconColor: "text-primary",
            },
            {
              label: "Profile views",
              value: stats.data?.views ?? 0,
              icon: Search,
              bgGrad: "from-amber-500/15 to-orange-500/5",
              glow: "bg-amber-500",
              iconColor: "text-amber-500",
            },
            {
              label: "Fully funded",
              value: stats.data?.fullyFunded ?? 0,
              icon: Wallet,
              bgGrad: "from-purple-500/10 to-fuchsia-500/5",
              glow: "bg-purple-500",
              iconColor: "text-purple-500",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl sm:rounded-[2.5rem] border border-border/40 bg-card p-4 sm:p-7 shadow-sm transition-all duration-500 hover:-translate-y-1.5 hover:shadow-xl"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${s.bgGrad} opacity-50 dark:opacity-20`} />
              
              <div className={`absolute -right-24 -top-24 size-64 rounded-full ${s.glow} opacity-0 blur-[60px] transition-all duration-700 group-hover:scale-150 group-hover:opacity-20 dark:group-hover:opacity-30`} />
              
              <div className="relative z-10 flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-foreground/70">
                <span className={`flex size-8 sm:size-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-border/50 bg-background shadow-sm ${s.iconColor}`}>
                  <s.icon className="size-4 sm:size-5" />
                </span>
                <span className="truncate">{s.label}</span>
              </div>
              <p className="relative z-10 mt-4 sm:mt-8 font-display text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-foreground drop-shadow-sm">
                {s.value.toLocaleString("en-US")}
              </p>
            </div>
          ))}
        </div>
        )}
      </section>

      <section className="page-shell pb-12">
        <AdSlider placement="home-hero" />
      </section>

      {featured.isLoading ? (
        <section className="page-shell py-12">
          <Header title="Featured scholarships" href="/find" />
          <CardGridSkeleton count={9} />
        </section>
      ) : featured.data?.items?.length ? (
        <section className="page-shell py-12">
          <Header title="Featured scholarships" href="/find" />
          <p className="mb-6 -mt-3 max-w-2xl text-sm text-muted-foreground">
            Fully funded programmes students actually open. Each card shows the award, time left, and a path to the official apply page.
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
            {featured.data.items.map((s, i) => (
              <ScholarshipCard key={s.id} item={s} priority={i < 2} />
            ))}
          </div>
        </section>
      ) : null}

      {latest.isLoading ? (
        <section className="page-shell py-12">
          <Header title="Latest opportunities" href="/find" />
          <CardGridSkeleton count={9} />
        </section>
      ) : latest.data?.items?.length ? (
        <section className="page-shell py-12">
          <Header title="Latest opportunities" href="/find" />
          <p className="mb-6 -mt-3 max-w-2xl text-sm text-muted-foreground">
            Fresh listings as they land. Save a shortlist, then track essays and interviews from your dashboard.
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
            {latest.data.items.map((s, i) => (
              <ScholarshipCard key={s.id} item={s} isNew={i < 3} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="page-shell py-8">
        <RichAdBanner placement="home-after-latest" />
      </section>

      <section className="page-shell content-visibility-auto py-12 sm:py-16">
        <h2 className="mb-6 font-display text-2xl font-bold tracking-tight">Browse by category</h2>
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-4">
          {HOME_CATEGORIES.map((c) => (
            <Link
              key={c}
              href={`/find?level=${encodeURIComponent(c)}`}
              className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card p-3 sm:rounded-full sm:px-6 sm:py-4 font-semibold shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              <div className="relative z-10 flex items-center gap-2.5 sm:gap-3">
                <div className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl sm:rounded-full bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground">
                  {CATEGORY_ICONS[c] || <Sparkles className="size-4 sm:size-5" />}
                </div>
                <span className="text-xs sm:text-sm font-semibold transition-colors group-hover:text-foreground line-clamp-1">{c}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* DESTINATIONS SECTION */}
      {destinations.data?.length ? (
        <section className="page-shell content-visibility-auto py-12 sm:py-16">
          <div className="mb-6 sm:mb-8 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight">Top study destinations</h2>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">Explore opportunities in world-class host countries.</p>
            </div>
            <Link
              href="/find"
              className="group flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary transition-all duration-300 hover:bg-primary/20 hover:shadow-sm active:scale-95 sm:px-4 sm:text-sm"
            >
              <span>View all</span>
              <ArrowRight className="size-3.5 sm:size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {destinations.data.map((d) => (
              <Link
                key={d.id}
                href={`/find?country=${encodeURIComponent(d.country)}`}
                className="group relative flex h-64 flex-col justify-between overflow-hidden rounded-[2rem] border border-border/50 bg-card p-6 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-primary/40 hover:shadow-xl"
              >
                <LazyImage
                  src={destinationCover(d.id, d.image_url)}
                  alt={d.country}
                  fallbackId={d.id}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/30 transition-colors duration-300 group-hover:from-black/90 group-hover:via-black/55 group-hover:to-black/35" />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="rounded-full bg-black/55 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                    <CountryFlag country={d.country} /> {d.country}
                  </span>
                </div>
                <div className="relative z-10">
                  <p className="font-display text-2xl font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{d.country}</p>
                  <p className="mt-1 text-xs font-medium text-white drop-shadow-sm">
                    {d.scholarship_count ? `${d.scholarship_count} opportunities` : "Active programmes"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* GUIDES HUB PREVIEW SECTION */}
      {blogs.isLoading ? (
        <section className="page-shell content-visibility-auto py-12 sm:py-16">
          <Header title="Scholarship Guides & Advice" href="/guides" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <GuideCardSkeleton key={i} />)}
          </div>
        </section>
      ) : blogs.data?.items?.length ? (
        <section className="page-shell content-visibility-auto py-12 sm:py-16">
          <div className="mb-6 sm:mb-8 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight">Scholarship masterclasses</h2>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">Expert guides on writing essays, interview prep, and budgeting.</p>
            </div>
            <Link
              href="/guides"
              className="group flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary transition-all duration-300 hover:bg-primary/20 hover:shadow-sm active:scale-95 sm:px-4 sm:text-sm"
            >
              <span>All guides</span>
              <ArrowRight className="size-3.5 sm:size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {blogs.data.items.map((b) => (
              <Link
                key={b.id}
                href={`/guides/${b.slug}`}
                className="group flex flex-col overflow-hidden rounded-[2rem] border border-border/50 bg-card shadow-sm transition-all duration-500 hover:-translate-y-1.5 hover:border-primary/40 hover:shadow-xl"
              >
                <div className="relative h-44 overflow-hidden">
                  <LazyImage src={b.cover_image_url || stockCover(b.id)} alt={b.title} fallbackId={b.id} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary">{b.category}</span>
                  <h3 className="mt-2 font-display text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-2">
                    {b.title}
                  </h3>
                  <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{b.excerpt}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* FAQS SECTION */}
      <section className="page-shell py-16">
        <FaqAccordion title="Frequently asked questions" items={faqItems} />
      </section>

      {/* NEWSLETTER SUBSCRIPTION */}
      <section className="page-shell pb-24">
        <div className="relative overflow-hidden rounded-[3rem] border border-primary/20 bg-gradient-to-b from-primary/15 via-card/80 to-card p-10 shadow-2xl md:p-16 text-center">
          <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[100px]" />
          
          <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-primary shadow-sm backdrop-blur-md">
              <Mail className="size-3.5" /> Stay informed
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
              Get new scholarships in your inbox every week
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Join thousands of students receiving handpicked, verified scholarship opportunities, deadline reminders, and application tips.
            </p>

            <form onSubmit={handleSubscribe} className="mt-8 flex w-full max-w-xl flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Mail className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (subscribed) setSubscribed(false);
                  }}
                  placeholder="Enter your email address…"
                  className="h-14 w-full rounded-2xl border border-border/80 bg-background/90 pl-12 pr-4 text-sm text-foreground shadow-inner outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/20 font-medium"
                />
              </div>
              <Button
                type="submit"
                disabled={isSubscribing}
                size="lg"
                className={`h-14 rounded-2xl px-8 font-bold shadow-md transition-all duration-300 active:scale-95 shrink-0 cursor-pointer ${
                  subscribed
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/30 ring-2 ring-primary/40"
                    : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/20"
                }`}
              >
                {isSubscribing ? (
                  "Subscribing..."
                ) : subscribed ? (
                  <>
                    <Check className="mr-2 size-5" />
                    <span>Subscribed!</span>
                  </>
                ) : (
                  <>
                    <Send className="mr-2 size-5" />
                    <span>Subscribe</span>
                  </>
                )}
              </Button>
            </form>
            <p className="mt-4 text-xs font-medium text-muted-foreground">
              ✓ Free weekly digest &nbsp;•&nbsp; No spam, unsubscribe anytime
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function Header({ title, href, label = "View all" }: { title: string; href: string; label?: string }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-3">
      <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">{title}</h2>
      <Link
        href={href}
        className="group flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary transition-all duration-300 hover:bg-primary/20 hover:shadow-sm active:scale-95 sm:px-4 sm:text-sm"
      >
        <span>{label}</span>
        <ArrowRight className="size-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1 sm:size-4" />
      </Link>
    </div>
  );
}
