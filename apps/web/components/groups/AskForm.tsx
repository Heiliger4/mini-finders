"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Row } from "@/components/counsellors/CounsellorFields";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { usePathname } from "@/lib/navigation";

const WORDS = {
  school: { name: "Name of the school", about: "Your role, the grades, and about how many students", hint: "I teach Grade 11 and 12. About 180 students." },
  company: { name: "Name of the company", about: "Your role, and the team you have in mind", hint: "I lead a team of 14 in customer service." },
  brand: { name: "The name people should see", about: "What you do, and who will take the test", hint: "I run a tutorial centre in Hawassa. About 60 students each term." },
};

export function AskForm({ kind }: { kind: keyof typeof WORDS }) {
  const { me, loading } = useAuth();
  const path = usePathname();
  const mine = useQuery({ queryKey: ["test-orgs"], queryFn: () => api<{ id: string; kind: string; name: string; status: string }[]>("/test-orgs"), enabled: Boolean(me) });
  const [f, setF] = useState({ name: "", city: "", website: "", about: "" });
  const [busy, setBusy] = useState(false);
  const w = WORDS[kind];
  const here = mine.data?.find((o) => o.kind === kind && o.status !== "declined");
  if (loading || (me && mine.isLoading)) return <div className="h-64" />;
  if (here)
    return (
      <div className="max-w-2xl rounded-2xl border border-border bg-canvas p-7 md:p-9">
        <h3 className="text-xl font-semibold">{here.status === "approved" ? `${here.name} is ready` : `We have your request for ${here.name}`}</h3>
        <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{here.status === "approved" ? "Make a group and share its code." : "We read each one by hand. It appears in your dashboard, and you can make groups once it is approved."}</p>
        <ButtonLink href="/dashboard?tab=groups" className="mt-6">Open in the dashboard</ButtonLink>
      </div>
    );
  if (!me)
    return (
      <div className="max-w-2xl rounded-2xl border border-border bg-canvas p-7 md:p-9">
        <h3 className="text-xl font-semibold">Sign in first</h3>
        <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">You need a free account, because the results belong to one person. The people who take the test do not need one.</p>
        <div className="mt-6 flex flex-wrap gap-3"><ButtonLink href={`/auth?mode=signup&next=${encodeURIComponent(path)}`}>Create account</ButtonLink><ButtonLink href={`/auth?next=${encodeURIComponent(path)}`} variant="outline">Sign in</ButtonLink></div>
      </div>
    );
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/test-orgs", { method: "POST", body: JSON.stringify({ ...f, kind }) });
      toast.success("Sent. We read each request by hand.");
      await mine.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send");
    }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="max-w-3xl rounded-2xl border border-border bg-card p-6 md:p-9">
      <div className="grid gap-5 sm:grid-cols-2">
        <Row label={w.name} wide><Input required maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Row>
        <Row label="City"><Input maxLength={80} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></Row>
        <Row label="Website or page (optional)"><Input type="url" maxLength={300} placeholder="https://" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></Row>
        <Row label={w.about} wide><Textarea required maxLength={1000} rows={4} placeholder={w.hint} value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Row>
      </div>
      <Button type="submit" size="lg" className="mt-6" disabled={busy}>{busy ? "Sending\u2026" : "Send request"}</Button>
    </form>
  );
}
