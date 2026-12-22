import type { Metadata } from "next";
import { TrainingClient, type CourseModule } from "@/components/training/TrainingClient";
import { NextSteps } from "@/components/guidance/kit";
import { api } from "@/lib/api";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Free Counsellor Training with a Certificate";
const description = "Six short parts on guiding students well: running a session, checking funds, giving feedback and earning trust. Free.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/counsellor-training" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/counsellor-training" } };
export const revalidate = 3600;

export default async function TrainingPage() {
  const modules = await api<CourseModule[]>("/training", { next: { revalidate: 3600 } } as RequestInit).catch(() => null);
  return (
    <>
      <TrainingClient initial={modules} />
      <NextSteps title="Use what you learned" steps={[
        { label: "Become a counsellor", note: "Your own page, calendar and price.", href: "/become-a-counsellor" },
        { label: "Find open scholarships", note: "Sorted by the nearest deadline.", href: "/find?funding=full&sort=deadline" },
        { label: "Read how each fund works", note: "Guides written from the official pages.", href: "/guides" },
      ]} />
    </>
  );
}
