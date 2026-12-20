"use client";

import { useQuery } from "@tanstack/react-query";
import { Video } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useAuth } from "@/components/providers/auth-provider";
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
    <div className="space-y-10">
      {all && <List title="Every session on the calendar" rows={all} who={(b) => `${b.attendee_name || b.attendee_email || "Student"} with ${counsellor(b) ?? "no counsellor chosen"}`} contact={(b) => b.attendee_email} empty="No bookings yet. They appear here once the Cal.com webhook is connected (see the README)." />}
      {me?.isCounsellor && (!all || asCounsellor.length > 0) && <List title="Booked with you" rows={asCounsellor} who={(b) => b.attendee_name || b.attendee_email || "Student"} contact={(b) => b.attendee_email} empty="Nobody has booked yet. New bookings will appear here." />}
      {(!me?.isCounsellor || asStudent.length > 0) && (
        <List title="Sessions you booked" rows={asStudent} who={(b) => counsellor(b) ?? "Finders"} empty="You have no sessions. They appear here when you book with the same email as your account, once that email is confirmed." action />
      )}
    </div>
  );
}

function List({ title, rows, who, contact, empty, action }: { title: string; rows: Booking[]; who: (b: Booking) => string; contact?: (b: Booking) => string | null; empty: string; action?: boolean }) {
  const now = new Date().toISOString();
  const upcoming = rows.filter((b) => b.ends_at >= now && b.status !== "cancelled");
  const rest = rows.filter((b) => !upcoming.includes(b)).reverse();
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <div className="dash-panel mt-4 px-6 py-12 text-center">
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">{empty}</p>
          {action && <ButtonLink href="/counsellors" className="mt-5">Find a counsellor</ButtonLink>}
        </div>
      ) : (
        [["Upcoming", upcoming], ["Past and cancelled", rest]].map(([label, list]) =>
          (list as Booking[]).length ? (
            <div key={label as string} className="mt-5">
              <h3 className="text-[13px] font-medium text-muted-foreground">{label as string}</h3>
              <ul className="dash-panel mt-2 divide-y divide-border">
                {(list as Booking[]).map((b) => {
                  const d = new Date(b.starts_at);
                  const live = label === "Upcoming";
                  return (
                    <li key={b.uid} className={cn("flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4", !live && "text-muted-foreground")}>
                      <div className="w-28 shrink-0">
                        <p className="font-semibold">{d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</p>
                        <p className="text-sm tabular-nums">{d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })} to {new Date(b.ends_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{who(b)}</p>
                        <p className="truncate text-[13px] text-muted-foreground">{b.title}{contact?.(b) ? ` · ${contact(b)}` : ""}</p>
                      </div>
                      {b.status !== "confirmed" && <span className="rounded bg-muted px-2 py-1 text-xs font-semibold capitalize">{b.status}</span>}
                      {live && b.meeting_url && <a href={b.meeting_url} target="_blank" rel="noreferrer" className={buttonStyles({ size: "sm" })}><Video className="size-4" /> Join</a>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null,
        )
      )}
    </section>
  );
}
