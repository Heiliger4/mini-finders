import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { Certificate } from "@/components/training/TrainingClient";
import { CertificateButton } from "@/components/training/CertificateButton";
import { api, ApiError } from "@/lib/api";

export const metadata: Metadata = { title: "Counsellor certificate", robots: { index: false } };

export default async function CertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const c = await api<{ code: string; name: string; issued_at: string; modules: string[] }>(`/training/certificates/${encodeURIComponent(code)}`, { cache: "no-store" }).catch((err) => {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  });
  if (!c) notFound();
  const date = new Date(c.issued_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div data-report className="bg-canvas">
      <div className="page-shell py-12 md:py-20">
        <p className="mx-auto mb-8 flex max-w-2xl items-center gap-2.5 text-[16px] print:hidden"><CircleCheck className="size-5 shrink-0 text-emerald" /> This certificate is real. Finders gave it to {c.name}.</p>
        <Certificate name={c.name} code={c.code} date={date} />
        <div className="mx-auto mt-10 max-w-2xl">
          <CertificateButton name={c.name} code={c.code} date={date} />
          <h2 className="mt-10 text-lg font-semibold">What the course covers</h2>
          <ul className="mt-3 list-inside list-disc space-y-1 text-[16px]">{c.modules.map((m) => <li key={m}>{m}</li>)}</ul>
          <p className="mt-5 text-[15px] leading-relaxed text-muted-foreground">It shows that someone finished a short course. It is not a licence, and Finders still checks each counsellor by hand before their page is public.</p>
        </div>
      </div>
    </div>
  );
}
