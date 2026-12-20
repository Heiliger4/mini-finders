"use client";

import { useQuery } from "@tanstack/react-query";
import { CounsellorCard, type Person } from "@/components/counsellors/CounsellorCard";
import { SectionHeading } from "@/components/layout/PageHeader";
import { api } from "@/lib/api";

/** Three counsellors who work with this group. Hidden while there are none. */
export function GuidanceCounsellors({ audience, topics, title, body, href }: { audience: string[]; topics: string[]; title: string; body: string; href: string }) {
  const list = useQuery({ queryKey: ["creators"], queryFn: () => api<Person[]>("/creators") });
  const fit = (list.data ?? []).filter(({ counsellor: c }) => c && c.audiences.some((a) => audience.includes(a)) && (!topics.length || c.topics.some((t) => topics.includes(t))));
  if (!fit.length) return null;
  return (
    <section className="border-t border-border">
      <div className="page-shell py-16 md:py-20">
        <SectionHeading title={title} description={body} href={href} linkLabel="All counsellors" />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {fit.slice(0, 3).map((p) => (
            <li key={p.id}>
              <CounsellorCard person={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
