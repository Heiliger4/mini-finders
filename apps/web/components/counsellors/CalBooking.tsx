"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { CAL_EVENT } from "@finders/shared";
import { useAuth } from "@/components/providers/auth-provider";

/** The Finders calendar on Cal.com. The booking carries the counsellor the student chose. */
export function CalBooking({ counsellor: { id, name } }: { counsellor: { id: string; name: string } }) {
  const { me } = useAuth();
  const { resolvedTheme } = useTheme();
  const [ready, setReady] = useState(false);
  const p = new URLSearchParams({ layout: "month_view", theme: resolvedTheme === "dark" ? "dark" : "light", "metadata[counsellor]": id, notes: `Counsellor: ${name}` });
  if (me?.user?.email) {
    p.set("email", me.user.email);
    p.set("name", me.profile?.full_name || me.user.name || "");
  }
  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-card">
      {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Opening the calendar…</p>}
      {/* From 768px wide, Cal.com sets the details, month and times side by side, which is much shorter. */}
      <iframe key={p.toString()} src={`https://cal.com/${CAL_EVENT}?${p}`} title={`Book a session with ${name}`} className="relative h-[600px] w-full md:h-[500px]" allow="payment" onLoad={() => setReady(true)} />
    </div>
  );
}
