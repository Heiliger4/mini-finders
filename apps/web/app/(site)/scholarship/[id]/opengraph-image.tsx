import { api } from "@/lib/api";
import { ogCard, OG_SIZE } from "@/lib/og-card";
import { awardLabel, cleanCountry, cleanTitle, formatDeadline } from "@/lib/scholarship";
import type { Scholarship } from "@/lib/types";

export const alt = "Scholarship on Finders";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await api<Scholarship>(`/scholarships/${id}`, { next: { revalidate: 3600 } }).catch(() => null);
  if (!s) return ogCard({ title: "Find the scholarship that pays for your degree" });

  const deadline = formatDeadline(s.deadline);
  return ogCard({
    eyebrow: [s.provider, cleanCountry(s.country)].filter(Boolean).join(" \u00b7 "),
    title: cleanTitle(s.title),
    badge: s.fully_funded ? "Fully funded" : undefined,
    facts: [
      ...(s.amount ? [{ label: "Award", value: awardLabel(s).split(/[,;] /)[0] }] : []),
      ...(s.study_level ? [{ label: "Level", value: s.study_level === "Any" ? "Any level" : s.study_level }] : []),
      ...(deadline ? [{ label: "Deadline", value: deadline }] : []),
    ],
  });
}
