"use client";

import { Circle, Line, Polygon, Svg, Text, View } from "@react-pdf/renderer";
import { MOTIVES, RIASEC, scoreTest, STYLES, type Answers } from "@finders/shared";
import { Bar, BLUE, CANVAS, Heading, INK, LINE, savePdf, serif, Sheet, SOFT, Title } from "@/components/pdf/kit";
import { fieldGuide } from "@/lib/fields";

type Props = { answers: Answers; name: string | null; brand?: { name: string; color: string | null } };
const type = (id: string) => RIASEC.find((t) => t.id === id)!;

export const reportPdf = (p: Props) => savePdf(`Career test report${p.name ? ` - ${p.name}` : ""}`, `${p.name ?? ""} ${p.brand?.name ?? ""}`, () => <ReportPdf {...p} />);

function ReportPdf({ answers, name, brand }: Props) {
  const r = scoreTest(answers);
  const [a, b, c] = r.code.map(type);
  const motives = MOTIVES.filter((m) => answers.motives.includes(m.id));
  return (
    <Sheet
      title="Career test report"
      brand={brand}
      band={
        <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: SOFT, marginBottom: 6 }}>{name ? `${name}, you are mostly` : "You are mostly"}</Text>
            <Title><Text style={{ color: a.color }}>{a.name.toLowerCase()}</Text>,</Title>
            <Title><Text style={{ color: b.color }}>{b.name.toLowerCase()}</Text> and</Title>
            <Title><Text style={{ color: c.color }}>{c.name.toLowerCase()}</Text></Title>
            <Text style={{ marginTop: 12 }}>{a.does} {b.does}</Text>
          </View>
          <Shape values={r.interests.map((i) => i.percentile)} />
        </View>
      }
    >
      {r.flat && <Text style={{ backgroundColor: "#fdf3df", color: "#8a5200", padding: 12, borderRadius: 6, marginBottom: 18 }}>You answered most tasks in a similar way, so the order below says less than usual. Try again on another day, and use the ends of the scale when you feel strongly.</Text>}
      <Heading>Three fields to look at first</Heading>
      {r.fields.slice(0, 3).map((f, i) => {
        const g = fieldGuide(f.id);
        return (
          <View key={f.id} wrap={false} style={{ flexDirection: "row", gap: 14, border: `1pt solid ${LINE}`, borderRadius: 8, padding: 12, marginBottom: 8 }}>
            <Text style={{ width: 20, fontFamily: serif(), fontSize: 24, lineHeight: 1.1, color: BLUE }}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}><Text style={{ flex: 1, fontSize: 12.5, fontWeight: 600 }}>{f.label}</Text><Text style={{ fontSize: 9, fontWeight: 600, color: f.fit === "Strong match" ? "#15803d" : f.fit === "Good match" ? BLUE : SOFT, marginTop: 2 }}>{f.fit}</Text></View>
              <Text style={{ color: SOFT, marginTop: 3 }}>{g.study}</Text>
              <Text style={{ marginTop: 6 }}><Text style={{ fontWeight: 600 }}>Where it leads: </Text>{g.jobs.slice(0, 4).join(", ")}</Text>
              <Text style={{ marginTop: 3 }}><Text style={{ fontWeight: 600 }}>Try it this month: </Text>{g.tryIt}</Text>
            </View>
          </View>
        );
      })}
      <Text style={{ color: SOFT, marginTop: 2, marginBottom: 24 }}>After those: {r.fields.slice(3, 6).map((f) => f.label).join(", ")}. A low place means your interests differ from theirs, not that you cannot do it.</Text>

      <Heading>What you enjoy</Heading>
      {[...r.interests].sort((x, y) => y.percentile - x.percentile).map((i) => (
        <View key={i.id} wrap={false} style={{ marginBottom: 11 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 3 }}><Text style={{ fontWeight: 600 }}>{type(i.id).name}</Text><Text style={{ color: SOFT }}>{i.percentile}</Text></View>
          <Bar value={i.percentile} color={type(i.id).color} />
          <Text style={{ fontSize: 9, color: SOFT, marginTop: 3 }}>Found in {type(i.id).places}.</Text>
        </View>
      ))}
      <Text style={{ fontSize: 9, color: SOFT, marginBottom: 24 }}>50 is the middle of everyone who took it. 80 means you enjoy it more than 80 in 100 people.</Text>

      <Heading>How you work</Heading>
      {r.styles.map((s) => {
        const d = STYLES.find((x) => x.id === s.id)!;
        return (
          <View key={s.id} wrap={false} style={{ borderTop: `0.75pt solid ${LINE}`, paddingVertical: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ fontWeight: 600 }}>{d.name}</Text><Bar value={((s.score - 1) / 4) * 100} color={BLUE} width={120} /></View>
            <Text style={{ color: SOFT, marginTop: 2 }}>{d[s.level]}</Text>
          </View>
        );
      })}
      {motives.length > 0 && (
        <View wrap={false} style={{ marginTop: 18 }}>
          <Heading>Questions to ask people in these jobs</Heading>
          {motives.map((m) => <View key={m.id} style={{ borderLeft: `2pt solid ${BLUE}`, paddingLeft: 10, marginBottom: 9 }}><Text style={{ fontWeight: 600 }}>{m.ask}</Text><Text style={{ fontSize: 9, color: SOFT }}>Because you chose: {m.label.toLowerCase()}</Text></View>)}
        </View>
      )}
      <Text wrap={false} style={{ marginTop: 16, padding: 14, borderRadius: 8, backgroundColor: CANVAS }}>Use this to start a talk with your family, a teacher or a counsellor, not to end one. It measures interest, not ability, and interests change. Questions: RIASEC Markers and Mini-IPIP, both in the public domain.</Text>
    </Sheet>
  );
}

const at = (i: number, share: number): [number, number] => {
  const angle = (Math.PI * 2 * i) / 6 - Math.PI / 2;
  return [115 + Math.cos(angle) * 70 * share, 100 + Math.sin(angle) * 70 * share];
};
const ring = (share: (i: number) => number) => Array.from({ length: 6 }, (_, i) => at(i, share(i)).join(",")).join(" ");

/** The six interests as a shape, as on the page. */
function Shape({ values }: { values: number[] }) {
  return (
    <View style={{ width: 230, height: 200 }}>
      <Svg viewBox="0 0 230 200" style={{ width: 230, height: 200 }}>
        {[1, 0.75, 0.5, 0.25].map((s) => <Polygon key={s} points={ring(() => s)} fill={s === 1 ? "#fff" : "none"} stroke="#c6d2e3" strokeWidth={0.75} />)}
        {values.map((_, i) => <Line key={i} x1={115} y1={100} x2={at(i, 1)[0]} y2={at(i, 1)[1]} stroke="#c6d2e3" strokeWidth={0.75} />)}
        <Polygon points={ring((i) => Math.max(values[i], 4) / 100)} fill={BLUE} fillOpacity={0.2} stroke={BLUE} strokeWidth={1.75} strokeLinejoin="round" />
        {values.map((v, i) => <Circle key={i} cx={at(i, Math.max(v, 4) / 100)[0]} cy={at(i, Math.max(v, 4) / 100)[1]} r={3.5} fill={RIASEC[i].color} stroke="#fff" strokeWidth={1.25} />)}
      </Svg>
      {RIASEC.map((t, i) => {
        const [x, y] = at(i, 1.26);
        return <View key={t.id} style={{ position: "absolute", left: x - 32, top: y - 11, width: 64 }}><Text style={{ textAlign: "center", fontSize: 8.5, lineHeight: 1.25, fontWeight: 600, color: INK }}>{t.name}</Text><Text style={{ textAlign: "center", fontSize: 8, lineHeight: 1.25, color: SOFT }}>{values[i]}</Text></View>;
      })}
    </View>
  );
}
