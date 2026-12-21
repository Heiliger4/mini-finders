"use client";

import { Link, Text, View } from "@react-pdf/renderer";
import { full, LINE, savePdf, SOFT } from "@/components/pdf/kit";
import { Banner, PAGE_COLORS, RoadBook, Tick, type Shape } from "@/components/pdf/road";
import type { Phase } from "@/lib/roadmap";

type Props = { job: string; color: string; icon: Shape[]; name: string | null; stage: string; phases: Phase[]; done: string[] };

export const roadmapPdf = (p: Props) => savePdf(`From today to ${p.job.toLowerCase()}`, p.name ?? "", () => <RoadmapPdf {...p} />);

function RoadmapPdf({ job, color, icon, name, stage, phases, done }: Props) {
  const steps = phases.flatMap((x) => x.steps);
  const left = (x: Phase) => x.steps.filter((s) => !done.includes(s.id)).length;
  return (
    <RoadBook title={job} kicker={name ? `The plan of ${name}` : "Your plan, year by year"} line={`From ${phases[0].from} to ${phases.at(-1)!.to}. Starting point: ${stage}.`} color={color} icon={icon} part={steps.filter((s) => done.includes(s.id)).length} whole={steps.length} stops={phases.map((x) => ({ name: x.title, note: `${x.from} to ${x.to}`, done: left(x) === 0 }))}>
      {phases.map((x, n) => {
        const c = PAGE_COLORS[n % PAGE_COLORS.length];
        const row = (s: Phase["steps"][number], i: number) => (
          <View key={s.id} wrap={false} style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, borderTop: i ? `0.75pt solid ${LINE}` : undefined, paddingVertical: 7, paddingHorizontal: 11 }}>
            <Tick on={done.includes(s.id)} color={c} />
            <Text style={{ flex: 1, fontSize: 10.5, color: done.includes(s.id) ? SOFT : undefined }}>{s.text}</Text>
            {s.href && <Link src={full(s.href)} style={{ fontSize: 9.5, fontWeight: 600, color: c }}>Open</Link>}
          </View>
        );
        return (
          <View key={x.id} style={{ marginBottom: 16 }}>
            <View wrap={false}>
              <Banner n={n + 1} title={x.title} note={x.goal} side={`${x.from} to ${x.to}`} color={c} above={left(x) === 0 ? "Done" : n === 0 ? "You are here" : undefined} />
              {x.steps.slice(0, 2).map(row)}
            </View>
            {x.steps.slice(2).map((s, i) => row(s, i + 2))}
          </View>
        );
      })}
      <Text style={{ marginBottom: 10, color: SOFT }}>Dates are a guide. People fail an exam, change their mind, have a child or get lucky. Come back, change your stage, and the plan starts from there.</Text>
    </RoadBook>
  );
}
