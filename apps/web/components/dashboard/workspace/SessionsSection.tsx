"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Video } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useAuth } from "@/components/providers/auth-provider";
import { Chip, Nothing, Panel } from "@/components/dashboard/kit";
import { buttonStyles } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Skeleton } from "@/components/ui/skeleton";

type Booking = { uid: string; title: string; starts_at: string; ends_at: string; attendee_name: string | null; attendee_email: string | null; meeting_url: string | null; status: string; counsellor?: null | { id: string; name: string; profile: { full_name: string | null } | null } };

export function SessionsSection() {
  const { me } = useAuth();
  const q = useQuery({ queryKey: ["bookings"], queryFn: () => api<{ asCounsellor: Booking[]; asStudent: Booking[]; all: Booking[] | null }>("/counsellors/bookings"), refetchInterval: 60_000 });
  if (q.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  const { asCounsellor = [], asStudent = [], all } = q.data ?? {};
  const counsellor = (b: Booking) => b.counsellor?.profile?.full_name || b.counsellor?.name;
  return (
    <div className="grid grid-cols-1 gap-4">
      {all && <List title="All sessions" rows={all} who={(b) => `${b.attendee_name || b.attendee_email || "Student"} with ${counsellor(b) ?? "no counsellor chosen"}`} contact={(b) => b.attendee_email} empty="No bookings yet. They appear here when a counsellor has connected their Cal.com." />}
      {me?.isCounsellor && (!all || asCounsellor.length > 0) && <List title="Booked with you" rows={asCounsellor} who={(b) => b.attendee_name || b.attendee_email || "Student"} contact={(b) => b.attendee_email} empty="No bookings to show. To see them here, open Counsellor profile and connect your Cal.com." />}
      {(!me?.isCounsellor || asStudent.length > 0) && (
        <List title="Sessions you booked" rows={asStudent} who={(b) => counsellor(b) ?? "Finders"} empty="No sessions to show. Cal.com emails you every booking, so look there first. Use the same email as your account to see them here too." action />
      )}
    </div>
  );
}

function List({ title, rows, who, contact, empty, action }: { title: string; rows: Booking[]; who: (b: Booking) => string; contact?: (b: Booking) => string | null; empty: string; action?: boolean }) {
  const now = new Date().toISOString();
  const upcoming = rows.filter((b) => b.ends_at >= now && b.status !== "cancelled");
  const past = rows.filter((b) => !upcoming.includes(b)).reverse();
  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return (
    <Panel icon={CalendarDays} title={title}>
      {!rows.length ? <Nothing icon={CalendarDays} title="No sessions" action={action && <ButtonLink href="/counsellors">Find a counsellor</ButtonLink>}>{empty}</Nothing> : (
        <div className="space-y-6">
          {[{ label: "Coming up", list: upcoming, live: true }, { label: "Past and cancelled", list: past, live: false }].filter((x) => x.list.length).map(({ label, list, live }) => (
            <section key={label}>
              <h3 className="mb-2 text-[13px] font-medium text-muted-foreground">{label}</h3>
              <ul className="grid gap-2">
                {list.map((b) => {
                  const d = new Date(b.starts_at);
                  return (
                    <li key={b.uid} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-canvas p-3">
                      <span className={cn("grid size-14 shrink-0 place-content-center rounded-xl text-center leading-tight", live ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}><span className="text-lg font-semibold tabular-nums">{d.getDate()}</span><span className="text-xs">{d.toLocaleDateString("en-GB", { month: "short" })}</span></span>
                      <div className="min-w-40 flex-1">
                        <p className="truncate text-[15px] font-semibold">{who(b)}</p>
                        <p className="truncate text-[13px] text-muted-foreground">{d.toLocaleDateString("en-GB", { weekday: "long" })}, {time(b.starts_at)} to {time(b.ends_at)}{contact?.(b) ? `. ${contact(b)}` : ""}</p>
                      </div>
                      {b.status !== "confirmed" && <Chip tone={b.status === "pending" ? "wait" : "plain"} className="capitalize">{b.status}</Chip>}
                      {live && b.meeting_url && <a href={b.meeting_url} target="_blank" rel="noreferrer" className={buttonStyles()}><Video className="size-4" /> Join</a>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Panel>
  );
}
