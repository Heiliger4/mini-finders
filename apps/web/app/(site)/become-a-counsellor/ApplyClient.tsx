"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import type { CounsellorFields } from "@finders/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import { BLANK_COUNSELLOR, CounsellorFieldset, Row } from "@/components/counsellors/CounsellorFields";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const BENEFITS = [
  ["Your own page", "Students find you by topic and language, and read what you can help with."],
  ["Bookings handled for you", "Students pick a time on the Finders calendar, and you see each session in your dashboard."],
  ["Messages in one place", "Answer questions before anyone commits to a session."],
  ["Your price", "Offer a free first call, charge by the hour, or volunteer."],
];

export function ApplyClient() {
  const { me, loading } = useAuth();
  const mine = useQuery({ queryKey: ["counsellor-application"], queryFn: () => api<{ status: string }>("/counsellors/application"), enabled: Boolean(me) });
  const [form, setForm] = useState<CounsellorFields & { name: string; email: string; motivation: string; proof_url: string }>({ ...BLANK_COUNSELLOR, name: "", email: "", motivation: "", proof_url: "" });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const status = sent ? "pending" : mine.data?.status;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/counsellors/application", { method: "POST", body: JSON.stringify(form) });
      setSent(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-shell grid gap-12 py-10 md:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
      <section aria-labelledby="benefits">
        <h2 id="benefits" className="text-lg font-semibold">What you get</h2>
        <ul className="mt-4 border-t border-border">
          {BENEFITS.map(([title, body]) => (
            <li key={title} className="border-b border-border py-4">
              <p className="font-medium">{title}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">We check every application by hand before a profile goes public. New to this? Our <Link href="/counsellor-training" className="font-medium text-primary underline-offset-4 hover:underline">free training</Link> takes just over an hour and puts a mark on your page.</p>
      </section>

      <section aria-label="Application">
        {loading || (me && mine.isLoading) ? null : me?.isCounsellor || status === "approved" ? (
          <Notice title="You are already part of the team" body="Edit your public page in the dashboard." href="/dashboard?tab=counsellor" action="Open counsellor profile" />
        ) : status === "pending" ? (
          <Notice title="We have your application" body={me ? "We read each one by hand. When it is approved, your page goes live." : "We read each one by hand. If it is approved, we create your account and send you the sign-in details."} href="/counsellors" action="See the counsellors" />
        ) : (
          <form onSubmit={submit} className="rounded-xl border border-border bg-card p-5 md:p-7">
            {status === "declined" && <p className="mb-6 rounded-lg bg-amber/10 px-4 py-3 text-sm text-amber">Your last application was not accepted. You can send a new one with more detail.</p>}
            {!me && (
              <div className="mb-6">
                <p className="mb-5 text-[15px] leading-relaxed text-muted-foreground">
                  You do not need an account. If we approve you, we create one and send you the sign-in details. Already on Finders? <Link href="/auth" className="font-medium text-primary underline-offset-4 hover:underline">Sign in</Link> first, so you keep one login.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Row label="Full name"><Input required maxLength={120} autoComplete="name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></Row>
                  <Row label="Email"><Input required type="email" maxLength={255} autoComplete="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} /></Row>
                </div>
              </div>
            )}
            <CounsellorFieldset value={form} onChange={(next) => setForm((f) => ({ ...f, ...next }))} />
            <div className="mt-6 space-y-4">
              <Row label="Tell us about your experience helping students">
                <Textarea required minLength={40} maxLength={2000} rows={5} value={form.motivation} onChange={(e) => setForm((f) => ({ ...f, motivation: e.target.value }))} />
              </Row>
              <Row label="LinkedIn or another page that shows who you are">
                <Input type="url" maxLength={500} placeholder="https://" value={form.proof_url} onChange={(e) => setForm((f) => ({ ...f, proof_url: e.target.value }))} />
              </Row>
            </div>
            <Button type="submit" size="lg" className="mt-7" disabled={busy}>{busy ? "Sending…" : "Send application"}</Button>
          </form>
        )}
      </section>
    </div>
  );
}

function Notice({ title, body, href, action }: { title: string; body: string; href: string; action: string }) {
  return (
    <div className="rounded-xl border border-border bg-canvas p-7 md:p-9">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground">{body}</p>
      <ButtonLink href={href} className="mt-6">{action}</ButtonLink>
    </div>
  );
}
