import type { Metadata } from "next";
import { GroupTest } from "@/components/groups/GroupTest";

export const metadata: Metadata = { title: "Career test", robots: { index: false } };

export default async function GroupTestPage({ params }: { params: Promise<{ code: string }> }) {
  return <GroupTest code={(await params).code} />;
}
