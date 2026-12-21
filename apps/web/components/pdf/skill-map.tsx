"use client";

import { Link, Text, View } from "@react-pdf/renderer";
import { INK, savePdf, SOFT } from "@/components/pdf/kit";
import { Banner, PAGE_COLORS, RoadBook, soft, Tick, type Shape } from "@/components/pdf/road";
import type { Mark, Marks, Stage, Topic } from "@/lib/skill-maps";

type Props = { job: string; line: string; color: string; icon: Shape[]; stages: Stage[]; marks: Marks };

export const skillMapPdf = (p: Props) => savePdf(`${p.job} roadmap`, "", () => <SkillMapPdf {...p} />);

function SkillMapPdf({ job, line, color, icon, stages, marks }: Props) {
  const all = stages.flatMap((s) => s.topics);
  const count = (list: Topic[]) => list.filter((t) => marks[t.id] === "done").length;
  return (
    <RoadBook title={job} kicker="Your roadmap" line={line} color={color} icon={icon} part={count(all)} whole={all.length} stops={stages.map((s) => ({ name: s.title, note: `${s.topics.length} things to learn`, done: count(s.topics) === s.topics.length }))}>
      {stages.map((s, n) => {
        const c = PAGE_COLORS[n % PAGE_COLORS.length];
        const pairs = Array.from({ length: Math.ceil(s.topics.length / 2) }, (_, i) => s.topics.slice(i * 2, i * 2 + 2));
        const row = (pair: Topic[], i: number) => <View key={i} wrap={false} style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>{pair.map((t) => <Card key={t.id} topic={t} mark={marks[t.id]} color={c} />)}</View>;
        return (
          <View key={s.title} style={{ marginBottom: 14 }}>
            {/* A stage's name never stands alone at the foot of a page. */}
            <View wrap={false}>
              <Banner n={n + 1} title={s.title} note={s.goal} side={`${count(s.topics)} of ${s.topics.length}`} color={c} above={s.own && "What makes this job different"} />
              {s.task && (
                <View style={{ flexDirection: "row", gap: 16, borderRadius: 9, border: `1pt solid ${soft(c, 0.45)}`, paddingVertical: 9, paddingHorizontal: 12, marginBottom: 8 }}>
                  {[["Do this", s.task.make], ["You can go on when", s.task.ready]].map(([k, v]) => <View key={k} style={{ flex: 1 }}><Text style={{ fontWeight: 600, color: c }}>{k}</Text><Text style={{ marginTop: 1, fontSize: 9.5 }}>{v}</Text></View>)}
                </View>
              )}
              {row(pairs[0], 0)}
            </View>
            {pairs.slice(1).map((pair, i) => row(pair, i + 1))}
          </View>
        );
      })}
    </RoadBook>
  );
}

function Card({ topic: t, mark, color }: { topic: Topic; mark?: Mark; color: string }) {
  const state = mark === "learning" ? "Learning now" : mark === "skip" ? "Skipped" : !mark && t.later ? "Can wait" : "";
  return (
    <View style={{ flex: 1, flexDirection: "row", gap: 9, borderRadius: 9, backgroundColor: soft(mark === "done" ? "#15803d" : color, 0.08), paddingVertical: 9, paddingHorizontal: 11 }}>
      <Tick on={mark === "done"} color={color} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 11, fontWeight: 600, lineHeight: 1.3, color: mark === "skip" ? SOFT : INK }}>{t.title}</Text>
        <Text style={{ marginTop: 2, fontSize: 9.5, color: "#3f4c63" }}>{t.note}</Text>
        {t.url || state ? (
          <View style={{ flexDirection: "row", gap: 10, marginTop: 3, fontSize: 9, fontWeight: 600, color }}>
            {state ? <Text>{state}</Text> : null}
            {t.url ? <Link src={t.url} style={{ color }}>{new URL(t.url).hostname.replace(/^www\./, "")}</Link> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
