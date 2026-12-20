import type { Metadata } from "next";
import { TrainingClient, type CourseModule } from "@/components/training/TrainingClient";
import { NextSteps } from "@/components/guidance/kit";
import { api } from "@/lib/api";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Free Counsellor Training with a Certificate";
const description = "Six short parts on guiding students well: running a session, reading the career test, checking funds, giving feedback and earning trust. Free.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/counsellor-training" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/counsellor-training" } };
export const revalidate = 3600;

export default async function TrainingPage() {
  const modules = await api<CourseModule[]>("/training", { next: { revalidate: 3600 } } as RequestInit).catch(() => null);
  return (
    <>
      <TrainingClient initial={modules} />
      <NextSteps title="Use what you learned" steps={[
        { label: "Become a counsellor", note: "Your own page, calendar and price.", href: "/become-a-counsellor" },
        { label: "Give the test to a group", note: "With your own name and logo.", href: "/your-own-test" },
        { label: "Bring it to a school", note: "Six sessions, ready to teach.", href: "/for-schools" },
      ]} />
    </>
  );
}
