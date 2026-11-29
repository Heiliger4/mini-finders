"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { CreatorCardSkeleton } from "@/components/ui/skeleton";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { RichAdBanner } from "@/components/ads/Ads";
import { useAuth } from "@/components/providers/auth-provider";
import { Search, Users } from "lucide-react";
import type { Profile } from "@/lib/types";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";

type Creator = {
  id: string;
  profile: Profile | null;
  followerCount: number;
  postCount: number;
  scholarshipCount?: number;
};

export function CreatorsClient() {
  const { me } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const list = useQuery({ queryKey: ["creators"], queryFn: () => api<Creator[]>("/creators") });
  const following = useQuery({
    queryKey: ["following"],
    queryFn: () => api<string[]>("/me/following"),
    enabled: Boolean(me),
  });
  const set = new Set(following.data ?? []);
  const rows = (list.data ?? []).filter((c) => {
    const hay = `${c.profile?.full_name ?? ""} ${c.profile?.country ?? ""}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  async function toggle(id: string) {
    if (!me) {
      toast.error("Sign in to follow");
      return;
    }
    await api(`/managers/${id}/follow`, { method: "POST" });
    await qc.invalidateQueries({ queryKey: ["following"] });
    await qc.invalidateQueries({ queryKey: ["creators"] });
  }

  return (
    <div className="page-shell py-8 md:py-10">
      
      {/* HERO SECTION */}
      <section className="relative mb-10 overflow-hidden rounded-[2.5rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-background px-8 py-12 shadow-[0_8px_30px_hsl(var(--primary)/0.06)] md:px-12">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[500px] rounded-full bg-primary/20 blur-[100px]" />
        <div className="pointer-events-none absolute -left-32 -bottom-32 size-[500px] rounded-full bg-sky-500/10 blur-[100px]" />
        
        <div className="relative z-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-primary shadow-sm backdrop-blur-md">
            <Users className="size-3.5" /> Community
          </p>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
            Creators
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Meet the managers, advisors, and alumni who publish scholarships and share expert guides on Finders.
          </p>
          
          <div className="mt-8 flex w-full max-w-md items-center relative">
             <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70" />
             <input 
               type="text" 
               className="h-12 w-full rounded-full border border-border/60 bg-background/50 pl-11 pr-4 text-sm font-medium shadow-sm outline-none transition-all focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" 
               placeholder="Search name or country..." 
               value={q} 
               onChange={(e) => setQ(e.target.value)} 
             />
          </div>
        </div>
      </section>

      {/* CREATORS GRID */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.isLoading
          ? Array.from({ length: 8 }).map((_, i) => <CreatorCardSkeleton key={i} />)
          : rows.map((c) => (
          <div key={c.id} className="group relative overflow-hidden rounded-[2rem] border border-border/50 bg-card p-6 shadow-sm transition-all duration-500 hover:-translate-y-1.5 hover:border-primary/40 hover:shadow-xl">
            <div className="absolute -right-10 -top-10 size-32 rounded-full bg-primary/5 blur-3xl transition-colors duration-500 group-hover:bg-primary/15" />
            
            <div className="relative z-10 flex items-center gap-4">
              <CreatorAvatar name={c.profile?.full_name} src={c.profile?.avatar_url} className="size-14 text-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg font-bold text-foreground transition-colors group-hover:text-primary">{c.profile?.full_name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium text-muted-foreground">
                  <CountryFlag country={c.profile?.country} /> {c.profile?.country || "Global"}
                </p>
              </div>
            </div>
            
            <p className="relative z-10 mt-5 line-clamp-2 min-h-[40px] text-sm leading-relaxed text-muted-foreground">{c.profile?.bio || "Scholarship creator on Finders."}</p>
            
            <div className="relative z-10 mt-5 flex items-center justify-around rounded-2xl bg-muted/30 py-3 ring-1 ring-border/50">
               <div className="flex flex-col items-center">
                  <span className="text-lg font-extrabold text-foreground">{c.followerCount}</span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Followers</span>
               </div>
               <div className="h-8 w-px bg-border/60" />
               <div className="flex flex-col items-center">
                  <span className="text-lg font-extrabold text-foreground">{c.postCount}</span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Posts</span>
               </div>
               <div className="h-8 w-px bg-border/60" />
               <div className="flex flex-col items-center">
                  <span className="text-lg font-extrabold text-foreground">{c.scholarshipCount ?? 0}</span>
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Scholarships</span>
               </div>
            </div>
            
            <div className="relative z-10 mt-5 flex gap-2">
              <Link href={`/manager/${c.id}`} className="flex-1">
                <Button variant="outline" className="w-full rounded-full bg-card/50 font-bold backdrop-blur transition-transform active:scale-95 hover:bg-muted/80">View profile</Button>
              </Link>
              <Button 
                variant={set.has(c.id) ? "outline" : "primary"} 
                className={`rounded-full px-6 font-bold transition-transform active:scale-95 ${set.has(c.id) ? 'bg-card/50 backdrop-blur hover:bg-muted/80' : 'shadow-md shadow-primary/20'}`}
                onClick={() => void toggle(c.id)}
              >
                {set.has(c.id) ? "Following" : "Follow"}
              </Button>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-12">
        <RichAdBanner placement="creators-top" />
      </div>
    </div>
  );
}
