import type { Metadata } from "next";
import { api } from "@/lib/api";
import { DEFAULT_OG, metaDescription } from "@/lib/seo";
import type { Profile } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ userId: string }> }): Promise<Metadata> {
  const { userId } = await params;
  const creator = await api<{ profile: Profile | null }>(`/managers/${userId}`, { next: { revalidate: 3600 } }).catch(() => null);
  const name = creator?.profile?.full_name;
  if (!name) return { title: "Creator" };

  const description = metaDescription(creator?.profile?.bio || `Scholarships and guides published by ${name} on Finders.`);
  return {
    title: name,
    description,
    alternates: { canonical: `/manager/${userId}` },
    openGraph: { ...DEFAULT_OG, title: `${name} | Finders`, description, url: `/manager/${userId}` },
  };
}

export default function CreatorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
