"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";

/** The counsellor's own page on Cal.com. */
export function CalBooking({ link, name }: { link: string; name: string }) {
  const { me } = useAuth();
  const { resolvedTheme } = useTheme();
  const [ready, setReady] = useState(false);
  const p = new URLSearchParams({ layout: "month_view", theme: resolvedTheme === "dark" ? "dark" : "light" });
  if (me?.user?.email) {
    p.set("email", me.user.email);
    p.set("name", me.profile?.full_name || me.user.name || "");
  }
  return (
    <>
      <div className="relative overflow-hidden rounded-xl border border-border bg-card">
        {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Opening the calendar…</p>}
        {/* From 768px wide, Cal.com sets the details, month and times side by side, which is much shorter. */}
        <iframe key={p.toString()} src={`${link}?${p}`} title={`Book a session with ${name}`} className="relative h-[600px] w-full md:h-[500px]" allow="payment" onLoad={() => setReady(true)} />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">This is {name}&apos;s own calendar. <a href={link} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-0.5 font-medium text-primary underline-offset-4 hover:underline">Open it on Cal.com <ArrowUpRight className="size-3.5" /></a></p>
    </>
  );
}
