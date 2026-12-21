"use client";

import { COUNSEL_AUDIENCES, COUNSEL_LANGUAGES, COUNSEL_TOPICS, type CounsellorFields as Fields, type HelpFields } from "@finders/shared";
import { cn } from "@/lib/cn";
import { Input, Label } from "@/components/ui/input";

export const BLANK_COUNSELLOR: Fields = { headline: "", credentials: "", years: null, topics: [], audiences: [], languages: ["English", "Amharic"], city: "", price_note: "", cal_link: "" };

/** The questions shared by the application form and the counsellor's own settings. */
export function CounsellorFieldset({ value, onChange }: { value: Fields; onChange: (next: Partial<Fields>) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Row label="What you help with, in one line" wide>
          <Input required maxLength={160} placeholder="I help engineering graduates win Erasmus Mundus scholarships" value={value.headline} onChange={(e) => onChange({ headline: e.target.value })} />
        </Row>
        <Row label="Degrees, scholarships or certificates you hold">
          <Input maxLength={200} value={value.credentials ?? ""} onChange={(e) => onChange({ credentials: e.target.value })} />
        </Row>
        <Row label="Years of experience">
          <Input type="number" min={0} max={60} value={value.years ?? ""} onChange={(e) => onChange({ years: e.target.value ? Number(e.target.value) : null })} />
        </Row>
      </div>
      <HelpChips value={value} onChange={onChange} who="Who you work with" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Row label="Your Cal.com booking link" wide note={<>Students pick a time on your own calendar. In Cal.com, open an event type and copy its link. No account yet? <a href="https://cal.com/signup" target="_blank" rel="noreferrer noopener" className="font-medium text-primary underline-offset-4 hover:underline">Make a free one</a> and add the link later.</>}>
          <Input inputMode="url" maxLength={300} placeholder="cal.com/your-name/30min" value={value.cal_link ?? ""} onChange={(e) => onChange({ cal_link: e.target.value })} />
        </Row>
        <Row label="City"><Input maxLength={80} placeholder="Addis Ababa" value={value.city ?? ""} onChange={(e) => onChange({ city: e.target.value })} /></Row>
        <Row label="Price"><Input maxLength={120} placeholder="First 20 minutes free, then 500 ETB an hour" value={value.price_note ?? ""} onChange={(e) => onChange({ price_note: e.target.value })} /></Row>
      </div>
    </div>
  );
}

/** Topics, audiences and languages: the choices visitors filter by. */
export function HelpChips({ value, onChange, who }: { value: HelpFields; onChange: (next: Partial<HelpFields>) => void; who: string }) {
  return (
    <>
      <Chips label="Topics" options={COUNSEL_TOPICS} value={value.topics} onChange={(topics) => onChange({ topics })} />
      <Chips label={who} options={COUNSEL_AUDIENCES} value={value.audiences} onChange={(audiences) => onChange({ audiences })} />
      <Chips label="Languages" options={COUNSEL_LANGUAGES.map((l) => ({ id: l, label: l }))} value={value.languages} onChange={(languages) => onChange({ languages })} />
    </>
  );
}

export function Row({ label, wide, note, children }: { label: string; wide?: boolean; note?: React.ReactNode; children: React.ReactNode }) {
  const field = (
    <label className={cn("block", wide && "sm:col-span-2")}>
      <Label className="mb-1.5 text-sm">{label}</Label>
      {children}
    </label>
  );
  // A link inside a label would also press the field, so the note stands outside it.
  return note ? <div className={cn(wide && "sm:col-span-2")}>{field}<p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{note}</p></div> : field;
}

function Chips({ label, options, value, onChange }: { label: string; options: readonly { id: string; label: string }[]; value: string[]; onChange: (next: string[]) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.id);
          return (
            <button key={o.id} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== o.id) : [...value, o.id])} className={cn("h-10 cursor-pointer rounded-lg border px-3.5 text-sm font-medium transition-colors", on ? "border-primary bg-primary-soft text-primary" : "border-input bg-card hover:border-primary")}>
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
