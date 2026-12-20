"use client";

import { useState } from "react";
import { Check, Copy, Lock, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import { checkCv } from "@/lib/cv-check";

/** Paste a CV and see eight things a recruiter would notice. */
export function CvCheck() {
  const [text, setText] = useState("");
  const enough = text.trim().split(/\s+/).length >= 40;
  const { checks, words } = checkCv(text);
  const good = checks.filter((c) => c.ok).length;
  return (
    <div className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:grid-cols-2">
      <div className="flex flex-col p-6 md:p-8">
        <label htmlFor="cv-text" className="text-lg font-semibold">Paste your CV</label>
        <p className="mt-1 flex items-center gap-2 text-[15px] text-muted-foreground"><Lock className="size-4" /> It is checked in your browser and sent nowhere.</p>
        <Textarea id="cv-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={20000} placeholder={"Rahel Tadesse\nrahel@example.com | +251 9...\n\nExperience\n- Trained 12 new nurses in six months\n..."} className="mt-4 min-h-96 flex-1 resize-y font-mono text-[14px] leading-relaxed" />
      </div>
      <div className="border-border bg-canvas p-6 max-lg:border-t md:p-8 lg:border-l">
        {enough ? (
          <>
            <div className="flex items-end justify-between gap-4">
              <p role="status"><span className="font-serif text-6xl font-medium leading-none tracking-[-0.03em]">{good}</span><span className="ml-2 text-lg text-muted-foreground">of {checks.length} are good</span></p>
              <p className="text-[15px] tabular-nums text-muted-foreground">{words} words</p>
            </div>
            <ul className="mt-6 divide-y divide-border border-t border-border">
              {[...checks].sort((a, b) => Number(a.ok) - Number(b.ok)).map((c) => (
                <li key={c.title} className="flex gap-3.5 py-4">
                  <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-white", c.ok ? "bg-[#15803d]" : "bg-[#b4232f]")}>{c.ok ? <Check aria-label="Good" className="size-4" /> : <X aria-label="To fix" className="size-4" />}</span>
                  <span>
                    <span className="block text-[16px] font-semibold">{c.title}</span>
                    {!c.ok && <span className="mt-0.5 block text-[15px] leading-relaxed text-muted-foreground">{c.tip}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="grid h-full min-h-72 place-items-center text-center">
            <div className="max-w-xs">
              <p className="font-serif text-2xl font-medium">Eight quick checks</p>
              <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">Length, contact line, verbs, numbers, empty words and details you should leave out.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Three LinkedIn headlines from three answers. */
export function HeadlineBuilder() {
  const [f, setF] = useState({ role: "", field: "", proof: "" });
  const role = f.role.trim() || "Nurse";
  const field = f.field.trim() || "child health";
  const proof = f.proof.trim() || "300 children vaccinated in one day";
  const lines = [`${role} in ${field} | ${proof}`, `${role} working on ${field}. ${proof[0].toUpperCase()}${proof.slice(1)}`, `${proof[0].toUpperCase()}${proof.slice(1)} | ${role}, ${field}`];
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-14">
      <div className="space-y-5">
        {([["role", "What you are, or want to be", "Nurse"], ["field", "The area you work in", "child health"], ["proof", "One fact that proves it", "300 children vaccinated in one day"]] as const).map(([k, label, hint]) => (
          <label key={k} className="block"><span className="text-[16px] font-semibold">{label}</span><Input maxLength={90} placeholder={hint} className="mt-2 h-12 text-[16px]" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
        ))}
      </div>
      <ul className="space-y-3">
        {lines.map((l, i) => (
          <li key={i} className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
            <span><span className="block break-words text-lg font-semibold leading-snug">{l}</span><span className={cn("mt-1 block text-sm tabular-nums", l.length > 220 ? "text-destructive" : "text-muted-foreground")}>{l.length} of 220 characters</span></span>
            <Button variant="outline" size="icon" aria-label="Copy this headline" onClick={() => void navigator.clipboard.writeText(l).then(() => toast.success("Copied"))}><Copy className="size-4" /></Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
