// One drawing for each guidance page. Decorative: the page says the same in words.
import { BrandMark } from "@/components/brand/Wordmark";

const card = "rounded-2xl border border-border bg-background shadow-[0_24px_60px_-24px_hsl(var(--shadow)/0.28)]";

/** Choose a field: one student, nine roads. */
export function BranchVisual() {
  const ends = ["Computing", "Engineering", "Health", "Science", "Agriculture", "Business", "Law", "Education", "Arts"];
  return (
    <svg aria-hidden viewBox="0 0 520 440" className="w-full">
      {ends.map((name, i) => {
        const y = 26 + i * 48.5;
        const on = i === 2 || i === 3 || i === 7;
        return (
          <g key={name} className={on ? "text-primary" : "text-muted-foreground/45"}>
            <path d={`M96 220 C 220 220, 210 ${y}, 340 ${y}`} fill="none" stroke="currentColor" strokeWidth={on ? 4 : 2} strokeLinecap="round" className="branch-line" style={{ animationDelay: `${i * 70}ms` }} />
            <circle cx={350} cy={y} r={on ? 10 : 6} fill="currentColor" />
            <text x={374} y={y + 6} className={on ? "fill-foreground text-[19px] font-semibold" : "fill-muted-foreground text-[17px]"}>{name}</text>
          </g>
        );
      })}
      <circle cx={70} cy={220} r={46} className="fill-primary" />
      <text x={70} y={228} textAnchor="middle" className="fill-primary-foreground text-[23px] font-semibold">You</text>
    </svg>
  );
}

/** Study abroad: the boarding pass at the end of the plan. */
export function PassVisual() {
  return (
    <div aria-hidden className={`${card} mx-auto max-w-lg rotate-2 overflow-hidden`}>
      <div className="flex items-center justify-between bg-primary px-7 py-4 text-primary-foreground"><span className="flex items-center gap-2.5 font-serif text-lg font-semibold"><BrandMark className="size-7" /> Student</span><span className="text-[15px]">Boarding pass</span></div>
      <div className="px-7 pb-7 pt-6">
        <div className="flex items-end justify-between gap-4">
          <div><p className="font-serif text-5xl font-medium leading-none tracking-[-0.03em]">ADD</p><p className="mt-1.5 text-sm text-muted-foreground">Addis Ababa</p></div>
          <svg viewBox="0 0 160 54" className="mb-4 w-40 text-primary"><path d="M6 46 Q80 -14 154 46" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="6 6" /><path transform="translate(80 15) rotate(90) scale(.95)" d="M0-13c1.6 0 2.4 1.6 2.4 4v5.4L13 3.2V6L2.4 3v6.2l3.2 2.6V14L0 12.4-5.6 14v-2.2l3.2-2.6V3L-13 6V3.200L-2.400-3.600V-9c0-2.400.8-4 2.400-4z" fill="currentColor" /></svg>
          <div className="text-right"><p className="font-serif text-5xl font-medium leading-none tracking-[-0.03em]">DUB</p><p className="mt-1.5 text-sm text-muted-foreground">Dublin</p></div>
        </div>
        <dl className="mt-7 grid grid-cols-3 gap-4 border-t-2 border-dashed border-border pt-5 text-[15px]">
          {[["Admission", "In hand"], ["Visa", "Approved"], ["Fare", "Funded"]].map(([k, v]) => <div key={k}><dt className="text-sm text-muted-foreground">{k}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>)}
        </dl>
      </div>
    </div>
  );
}

/** Essays: a draft with the editor's pen on it. */
export function DraftVisual() {
  return (
    <div aria-hidden className={`${card} relative mx-auto max-w-md -rotate-1 px-8 py-9 font-serif text-[19px] leading-[2.05] sm:px-11`}>
      <p><span className="text-muted-foreground line-through decoration-destructive decoration-2">I have always been passionate about</span> water.</p>
      <p className="relative"><span className="rounded-sm bg-[#ffe39a] px-1 text-[#3d2804]">In 2024 our town raised its tariff</span> and nobody could say if it was fair.</p>
      <p className="mt-3">I spent six weeks with the meter readers <span className="rounded-sm bg-[#ffe39a] px-1 text-[#3d2804]">and 212 bills.</span></p>
      <svg viewBox="0 0 120 90" className="absolute -right-5 top-24 w-28 text-destructive max-sm:hidden"><path d="M6 30 C30 8 66 12 72 34 C78 56 40 64 34 46" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
      <p className="mt-5 border-t border-border pt-4 font-sans text-[15px] leading-normal text-destructive">Yes. Start here.</p>
    </div>
  );
}

/** Change direction: what you have already covers part of the new job. */
export function OverlapVisual() {
  return (
    <svg aria-hidden viewBox="0 0 540 380" className="w-full">
      <circle cx={196} cy={190} r={166} className="fill-primary/15 stroke-primary" strokeWidth={2.5} />
      <circle cx={344} cy={190} r={166} className="fill-[#f5a623]/15 stroke-[#d98a16]" strokeWidth={2.5} />
      <g className="fill-foreground text-[17px]">
        <text x={104} y={128} textAnchor="middle" className="text-[16px] font-semibold">Your job</text>
        {["Night shifts", "Dosing", "Wound care"].map((t, i) => <text key={t} x={104} y={172 + i * 32} textAnchor="middle" className="fill-muted-foreground">{t}</text>)}
        <text x={436} y={128} textAnchor="middle" className="text-[16px] font-semibold">The new job</text>
        {["Statistics", "Budgets", "Policy"].map((t, i) => <text key={t} x={436} y={172 + i * 32} textAnchor="middle" className="fill-muted-foreground">{t}</text>)}
        <text x={270} y={112} textAnchor="middle" className="text-[19px] font-semibold">You have this</text>
        {["Records", "Teamwork", "Calm", "Trust"].map((t, i) => <text key={t} x={270} y={160 + i * 34} textAnchor="middle" className="text-[19px] font-medium">{t}</text>)}
      </g>
    </svg>
  );
}

/** Find a job: the CV, with what a reader's eye stops on. */
export function CvVisual() {
  const mark = "rounded-sm bg-primary/20 px-1 font-semibold";
  return (
    <div aria-hidden className={`${card} mx-auto max-w-md rotate-1 p-8 text-[15px] leading-relaxed sm:p-10`}>
      <p className="font-serif text-3xl font-medium tracking-[-0.01em]">Rahel Tadesse</p>
      <p className="text-muted-foreground">Addis Ababa, +251 9…, rahel@…</p>
      <p className="mt-6 border-b border-border pb-1 font-semibold">Experience</p>
      <p className="mt-3 font-medium">Nurse, Tikur Anbessa Hospital</p>
      <ul className="mt-2 space-y-1.5">
        <li><span className={mark}>Trained</span> <span className={mark}>12</span> new nurses in six months</li>
        <li><span className={mark}>Planned</span> a vaccination day for <span className={mark}>300</span> children</li>
        <li><span className={mark}>Cut</span> lost records from <span className={mark}>9 a week to 1</span></li>
      </ul>
      <p className="mt-6 border-t border-border pt-4 text-muted-foreground">Highlighted: where a reader looks first</p>
    </div>
  );
}

/** Funded study: each year of work opens another door. */
export function YearsVisual() {
  const bars = [["Now", 74, "Erasmus Mundus"], ["2 years", 168, "Chevening, DAAD EPOS"], ["3 years", 262, "Ireland Fellows"]] as const;
  return (
    <svg aria-hidden viewBox="0 0 520 400" className="w-full">
      <line x1={16} x2={504} y1={346} y2={346} className="stroke-border" strokeWidth={2} />
      {bars.map(([year, h, fund], i) => {
        const x = 24 + i * 164;
        return (
          <g key={year}>
            <rect x={x} y={346 - h} width={144} height={h} rx={10} className="years-bar fill-primary" opacity={0.5 + i * 0.25} style={{ animationDelay: `${i * 130}ms` }} />
            <text x={x + 72} y={346 - h - 16} textAnchor="middle" className="fill-foreground text-[15px] font-semibold">{fund.split(", ").map((f, n) => <tspan key={f} x={x + 72} dy={n ? 19 : fund.includes(",") ? -19 : 0}>{f}</tspan>)}</text>
            <text x={x + 72} y={378} textAnchor="middle" className="fill-muted-foreground text-[17px]">{year}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Fellowships: the people you join. */
export function CircleVisual() {
  const dots = Array.from({ length: 12 }, (_, i) => [260 + Math.cos((i / 12) * Math.PI * 2) * (i % 2 ? 176 : 118), 200 + Math.sin((i / 12) * Math.PI * 2) * (i % 2 ? 176 : 118)]);
  const colors = ["#1949c8", "#15803d", "#c2571b", "#8a3ab9", "#0f766e", "#b4232f"];
  return (
    <svg aria-hidden viewBox="0 0 520 400" className="w-full">
      {dots.map(([x, y], i) => <line key={i} x1={260} y1={200} x2={x} y2={y} className="stroke-primary/30" strokeWidth={2} />)}
      {dots.map(([x, y], i) => { const [nx, ny] = dots[(i + 1) % 12]; return <line key={i} x1={x} y1={y} x2={nx} y2={ny} className="stroke-border" strokeWidth={1.5} />; })}
      {dots.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={i % 2 ? 19 : 14} fill={colors[i % 6]} className="stroke-canvas" strokeWidth={4} /><circle cx={x} cy={y - 4} r={i % 2 ? 5 : 3.600} fill="#fff" /><path d={`M${x - (i % 2 ? 9 : 6.5)} ${y + (i % 2 ? 11 : 8)}a${i % 2 ? 9 : 6.5} ${i % 2 ? 9 : 6.5} 0 0 1 ${i % 2 ? 18 : 13} 0`} fill="#fff" /></g>)}
      <circle cx={260} cy={200} r={44} className="fill-primary" />
      <text x={260} y={207} textAnchor="middle" className="fill-primary-foreground text-[21px] font-semibold">You</text>
    </svg>
  );
}
