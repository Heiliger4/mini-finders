"use client";

import { Link, Path, Rect, Svg, Text, View } from "@react-pdf/renderer";
import { BLUE, full, Heading, LINE, savePdf, serif, Sheet, SOFT, Title } from "@/components/pdf/kit";
import type { Phase } from "@/lib/roadmap";

type Props = { title: string; name: string | null; stage: string; phases: Phase[]; done: string[] };

export const roadmapPdf = (p: Props) => savePdf(p.title, p.name ?? "", () => <RoadmapPdf {...p} />);

function RoadmapPdf({ title, name, stage, phases, done }: Props) {
  const steps = phases.flatMap((x) => x.steps);
  const facts = [["For", name], ["Now", stage], ["Years", `${phases[0].from} to ${phases.at(-1)!.to}`], ["Done", `${steps.filter((s) => done.includes(s.id)).length} of ${steps.length} steps`]].filter(([, v]) => v);
  return (
    <Sheet
      title={title}
      band={
        <>
          <Title>{title}</Title>
          <View style={{ flexDirection: "row", gap: 26, marginTop: 14 }}>
            {facts.map(([k, v]) => <View key={k} style={{ maxWidth: 170 }}><Text style={{ fontSize: 8.5, color: SOFT }}>{k}</Text><Text style={{ fontWeight: 600 }}>{v}</Text></View>)}
          </View>
        </>
      }
    >
      {phases.map((x, n) => {
        const left = x.steps.filter((s) => !done.includes(s.id)).length;
        return (
          <View key={x.id} wrap={false} style={{ flexDirection: "row", paddingBottom: 12 }}>
            <View style={{ width: 84 }}>
              <Text style={{ fontFamily: serif(), fontSize: 23, lineHeight: 1.1, color: BLUE }}>{x.from}</Text>
              <Text style={{ fontSize: 9, color: SOFT, marginTop: 2 }}>to {x.to}</Text>
            </View>
            <View style={{ flex: 1, border: `1pt solid ${n === 0 ? BLUE : LINE}`, borderRadius: 8, padding: 14, paddingBottom: 5 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <Text style={{ flex: 1, fontFamily: serif(), fontSize: 16, lineHeight: 1.2 }}>{x.title}</Text>
                {(left === 0 || n === 0) && <Text style={{ fontSize: 9, fontWeight: 600, color: left === 0 ? "#15803d" : BLUE }}>{left === 0 ? "Done" : "You are here"}</Text>}
              </View>
              <Text style={{ color: SOFT, marginTop: 3, marginBottom: 6 }}>{x.goal}</Text>
              {x.steps.map((s) => (
                <View key={s.id} style={{ flexDirection: "row", alignItems: "flex-start", gap: 9, borderTop: `0.75pt solid ${LINE}`, paddingVertical: 4.5 }}>
                  <Tick on={done.includes(s.id)} />
                  <Text style={{ flex: 1, color: done.includes(s.id) ? SOFT : undefined }}>{s.text}</Text>
                  {s.href && <Link src={full(s.href)} style={{ fontSize: 9, fontWeight: 600, color: BLUE, textDecoration: "none" }}>Open</Link>}
                </View>
              ))}
            </View>
          </View>
        );
      })}
      <View wrap={false} style={{ marginTop: 6 }}>
        <Heading>Dates are a guide</Heading>
        <Text style={{ color: SOFT }}>People fail an exam, change their mind, have a child or get lucky. Come back, change your stage, and the plan starts from there.</Text>
      </View>
    </Sheet>
  );
}

const Tick = ({ on }: { on: boolean }) => (
  <Svg viewBox="0 0 24 24" style={{ width: 12, height: 12, marginTop: 1.5 }}>
    <Rect x={1.5} y={1.5} width={21} height={21} rx={5} fill={on ? BLUE : "#fff"} stroke={on ? BLUE : "#9fb0c8"} strokeWidth={2.5} />
    {on ? <Path d="M6.5 12.5l4 4 7.5-8.5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /> : null}
  </Svg>
);
