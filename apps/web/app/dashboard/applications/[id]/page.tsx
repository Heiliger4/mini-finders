"use client";

import { use, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, DollarSign, FileText, GraduationCap, Link2, StickyNote } from "lucide-react";
import { TRACKER_STATUSES } from "@finders/shared";
import { api } from "@/lib/api";
import type { ProfessorContact, TrackerRow } from "@/lib/types";
import { cn } from "@/lib/cn";
import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/card";
import { ParticleLoader } from "@/components/ui/particle-loader";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";
import { Quill } from "@/components/quill/Quill";
import { PaidNote, useHelp } from "@/components/plans/PaidHelp";
import { ButtonLink } from "@/components/ui/button-link";
import { PRIORITY_TONE, STATUS_CONFIG, isValidUrl, normalizeUrl, parseNotes } from "@/components/dashboard/workspace/application-helpers";

const BACK = "/dashboard?tab=applications";

const date = (value?: string | null) => (value ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—");
const words = (value?: string | null) => (value ? value.replaceAll("_", " ") : "Not started");

function Section({ icon: Icon, title, children, className }: { icon: React.ElementType; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("dash-panel p-5 sm:p-6", className)}>
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-primary" />
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-[15px] font-semibold">{children}</dd>
    </div>
  );
}

type Pager = { prev: TrackerRow | null; next: TrackerRow | null; at: number; total: number; stage: string };

function TopBar({ pager }: { pager: Pager }) {
  const step = "inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition-colors";
  const on = "hover:border-primary hover:text-primary";
  const off = "pointer-events-none opacity-40";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link href={BACK} className={cn(step, on)}>
        <ArrowLeft className="size-4" /> Back to the tracker
      </Link>
      {pager.total > 1 && (
        <nav aria-label="Applications in this stage" className="flex items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {pager.at + 1} of {pager.total} in {pager.stage}
          </span>
          <Link
            href={pager.prev ? `/dashboard/applications/${pager.prev.id}` : "#"}
            aria-disabled={!pager.prev}
            tabIndex={pager.prev ? undefined : -1}
            title={pager.prev?.scholarship_title}
            className={cn(step, pager.prev ? on : off)}
          >
            <ArrowLeft className="size-4" /> Previous
          </Link>
          <Link
            href={pager.next ? `/dashboard/applications/${pager.next.id}` : "#"}
            aria-disabled={!pager.next}
            tabIndex={pager.next ? undefined : -1}
            title={pager.next?.scholarship_title}
            className={cn(step, pager.next ? on : off)}
          >
            Next <ArrowRight className="size-4" />
          </Link>
        </nav>
      )}
    </div>
  );
}

// One application on its own page: every date, amount, status and link the tracker holds for it.
export default function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { me, loading } = useAuth();
  const quill = useHelp("quill");
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!me || !me.user)) router.replace("/auth");
  }, [me, loading, router]);

  const signedIn = Boolean(me?.user);
  // Admins have one page for every kind of entry, inside their own frame.
  const admin = Boolean(me?.isAdmin);
  useEffect(() => {
    if (admin) router.replace(`/dashboard?tab=applications&entry=${encodeURIComponent(id)}`);
  }, [admin, id, router]);
  const list = useQuery({ queryKey: ["tracker"], queryFn: () => api<TrackerRow[]>("/tracker"), enabled: signedIn });
  const professors = useQuery({ queryKey: ["professors"], queryFn: () => api<ProfessorContact[]>("/professors"), enabled: signedIn });
  const defs = useQuery({
    queryKey: ["tracker-definitions"],
    queryFn: () => api<{ definitions: any[]; sections: any[] }>("/trackers/definitions"),
    enabled: signedIn,
  });

  const row = list.data?.find((r) => r.id === id);

  // Left and right arrow keys step between applications.
  useEffect(() => {
    if (!row || !list.data) return;
    const same = list.data.filter((r) => r.status === row.status);
    const i = same.findIndex((r) => r.id === row.id);
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const go = e.key === "ArrowLeft" ? same[i - 1] : e.key === "ArrowRight" ? same[i + 1] : null;
      if (go) router.push(`/dashboard/applications/${go.id}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [row, list.data, router]);
  const ext = useMemo(() => parseNotes(row?.notes), [row?.notes]);

  if (loading || !signedIn || admin || list.isLoading) return <ParticleLoader label="Opening your application" />;

  if (!row) {
    return (
      <main className="page-shell py-16">
        <div className="dash-panel max-w-xl p-8">
          <h1 className="text-lg font-semibold">We couldn&apos;t find that application</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">It may have been deleted, or it belongs to another account.</p>
          <ButtonLink href={BACK} className="mt-6">
            Back to the tracker
          </ButtonLink>
        </div>
      </main>
    );
  }

  const stages: Array<string | { id?: string; name: string }> = defs.data?.definitions?.find((d) => d.slug === "applications")?.pipeline_stages ?? [];
  const custom = stages
    .map((st) => (typeof st === "string" ? { id: st.toLowerCase().replace(/[^a-z0-9]+/g, "_"), label: st } : { id: st.id || st.name.toLowerCase().replace(/[^a-z0-9]+/g, "_"), label: st.name }))
    .find((o) => o.id === row.status);
  const statusLabel = custom?.label || STATUS_CONFIG[row.status as (typeof TRACKER_STATUSES)[number]]?.label || row.status;
  const tone = STATUS_CONFIG[row.status as (typeof TRACKER_STATUSES)[number]]?.badgeColor ?? "bg-primary-soft text-primary border-primary-border";

  // Previous and next walk the same stage, in the order the board shows it.
  const siblings = (list.data ?? []).filter((r) => r.status === row.status);
  const at = siblings.findIndex((r) => r.id === row.id);
  const prev = at > 0 ? siblings[at - 1] : null;
  const next = at >= 0 && at < siblings.length - 1 ? siblings[at + 1] : null;
  const pager = { prev, next, at, total: siblings.length, stage: statusLabel };

  const checklist = ext.checklist ? Object.entries(ext.checklist) : [];
  const professor = row.professor_id ? professors.data?.find((p) => p.id === row.professor_id) : null;
  const links = [
    ext.essay_url && isValidUrl(ext.essay_url) ? { href: ext.essay_url, label: "Essay draft", icon: FileText } : null,
    row.application_link && isValidUrl(row.application_link) ? { href: row.application_link, label: "Application link", icon: Link2 } : null,
    row.portal_link && isValidUrl(row.portal_link) ? { href: row.portal_link, label: "Applicant portal", icon: Link2 } : null,
  ].filter((l): l is { href: string; label: string; icon: typeof Link2 } => Boolean(l));

  return (
    <main className="page-shell py-8 sm:py-10">
      <TopBar pager={pager} />

      <header className="mt-6 flex flex-col gap-4 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded-full border px-3 py-0.5 text-xs font-bold", tone)}>{statusLabel}</span>
            <Badge tone={PRIORITY_TONE[row.priority ?? "medium"]}>{row.priority ?? "medium"} priority</Badge>
            {row.deadline && <DeadlineBadge deadline={row.deadline} />}
          </div>
          <h1 className="mt-3 text-balance font-serif text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{row.scholarship_title}</h1>
          {ext.target_term && <p className="mt-1.5 text-[15px] text-muted-foreground">Target term: {ext.target_term}</p>}
        </div>
        {row.scholarship_id && (
          <ButtonLink href={`/scholarship/${row.scholarship_id}`} variant="outline" className="shrink-0">
            View the listing
          </ButtonLink>
        )}
      </header>

      <div className="mt-7">
        {/* Keyed: moving to the next application starts with its own documents. */}
        {quill.allowed ? <Quill key={row.id} application={row.id} title={row.scholarship_title} /> : !quill.hidden && quill.ready && <PaidNote name="Quill, the writing helper," note="It drafts letters and essays for this application." />}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Section icon={Calendar} title="Timeline and key dates">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
            <Fact label="Deadline">{date(row.deadline)}</Fact>
            <Fact label="Applied">{date(row.applied_date)}</Fact>
            <Fact label="Interview">{date(row.interview_date)}</Fact>
            <Fact label="Decision">{date(row.result_date)}</Fact>
          </dl>
        </Section>

        <Section icon={DollarSign} title="Funding and fees">
          <dl className="grid grid-cols-3 gap-x-4 gap-y-5">
            <Fact label="Award">
              <span className="text-primary">{row.amount || "—"}</span>
            </Fact>
            <Fact label="Application fee">{ext.application_fee ? `$${ext.application_fee}` : "—"}</Fact>
            <Fact label="Fee waived">{ext.fee_waived ? "Yes" : "No"}</Fact>
          </dl>
        </Section>

        <Section icon={GraduationCap} title="Progress and advisor">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
            {professor && (
              <div className="col-span-full border-b border-border pb-4">
                <dt className="text-xs font-medium text-muted-foreground">Linked professor or advisor</dt>
                <dd className="mt-1 text-[15px] font-semibold text-primary">
                  {professor.name}
                  {professor.university ? ` (${professor.university})` : ""}
                </dd>
              </div>
            )}
            <Fact label="Essay draft">{words(row.essay_status)}</Fact>
            <Fact label="Documents">{words(row.documents_status)}</Fact>
            <Fact label="Recommendation letters">{words(row.recommendation_letters)}</Fact>
          </dl>
        </Section>

        <Section icon={FileText} title="Essay and links">
          {ext.essay_prompt && (
            <div className="mb-4">
              <p className="text-xs font-medium text-muted-foreground">Essay prompt</p>
              <p className="mt-1.5 rounded-xl border border-border bg-background p-3 text-sm leading-relaxed">{ext.essay_prompt}</p>
            </div>
          )}
          {links.length ? (
            <div className="flex flex-wrap gap-2">
              {links.map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={normalizeUrl(href)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
                >
                  <Icon className="size-4" /> {label} ↗
                </a>
              ))}
            </div>
          ) : (
            !ext.essay_prompt && <p className="text-sm text-muted-foreground">No links saved yet.</p>
          )}
        </Section>

        {checklist.length > 0 && (
          <Section icon={CheckCircle2} title="Requirements checklist">
            <ul className="grid gap-2 sm:grid-cols-2">
              {checklist.map(([key, done]) => (
                <li key={key} className="flex items-center gap-2.5 rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm">
                  <span className={cn("size-2 rounded-full", done ? "bg-emerald-500" : "bg-muted-foreground/40")} />
                  <span className="font-medium capitalize">{key.replace(/_/g, " ")}</span>
                  <span className={cn("ml-auto text-xs font-bold", done ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>{done ? "Ready" : "Pending"}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {ext.user_notes && (
          <Section icon={StickyNote} title="Notes and reminders" className={checklist.length > 0 ? "" : "lg:col-span-2"}>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{ext.user_notes}</p>
          </Section>
        )}
      </div>

      <div className="mt-8 border-t border-border pt-6">
        <TopBar pager={pager} />
      </div>
    </main>
  );
}
