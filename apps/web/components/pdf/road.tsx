"use client";

// The look of a road on paper: a full cover with the whole way on it, then pages with the road down the side.
import type { ReactNode } from "react";
import { Circle, Document, G, Line, Link, Page, Path, Polyline, Rect, Svg, Text, View } from "@react-pdf/renderer";
import { INK, LINE, Mark, sans, serif, SOFT } from "@/components/pdf/kit";

export const GREEN = "#15803d";
const ROAD = "#26324d";
export const PAGE_COLORS = ["#1949c8", "#0f766e", "#7e3aaf", "#b4481a", "#b4232f", "#2d7a32", "#0b6a8f", "#a32a72"];
/** A colour mixed with white, for soft backgrounds. */
export const soft = (hex: string, share = 0.1) => `#${[1, 3, 5].map((i) => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * share).toString(16).padStart(2, "0")).join("")}`;

/** The icon on the screen, as shapes that the PDF can draw. */
export type Shape = { tag: string; at: Record<string, string> };
export const shapesOf = (svg: Element | null): Shape[] => [...(svg?.children ?? [])].map((el) => ({ tag: el.tagName, at: Object.fromEntries([...el.attributes].map((a) => [a.name, a.value])) }));
function Shapes({ list, color, width }: { list: Shape[]; color: string; width: number }) {
  const line = { fill: "none", stroke: color, strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return list.map(({ tag, at }, i) => {
    if (tag === "path") return <Path key={i} d={at.d} {...line} />;
    if (tag === "circle") return <Circle key={i} cx={at.cx} cy={at.cy} r={at.r} {...line} />;
    if (tag === "rect") return <Rect key={i} x={at.x ?? 0} y={at.y ?? 0} width={at.width} height={at.height} rx={at.rx} {...line} />;
    if (tag === "line") return <Line key={i} x1={at.x1} y1={at.y1} x2={at.x2} y2={at.y2} {...line} />;
    if (tag === "polyline") return <Polyline key={i} points={at.points} {...line} />;
    return null;
  });
}

export type CoverStop = { name: string; note: string; done: boolean };
type Book = { title: string; kicker: string; line?: string; color: string; icon: Shape[]; stops: CoverStop[]; part: number; whole: number; children: ReactNode };

const W = 595;
const TOP = 372;

/** The whole file: cover, then the pages. */
export function RoadBook({ title, kicker, line, color, icon, stops, part, whole, children }: Book) {
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const gap = Math.min(78, 372 / stops.length);
  const spot = (n: number) => ({ x: n % 2 ? 372 : 223, y: 34 + n * gap });
  const end = { x: W / 2, y: spot(stops.length - 1).y + Math.min(58, gap) };
  const way = [...stops.map((_, n) => spot(n)), end].reduce((d, p, n, list) => {
    const from = n ? list[n - 1] : { x: W / 2, y: -26 };
    const mid = (from.y + p.y) / 2;
    return `${d}C${from.x} ${mid} ${p.x} ${mid} ${p.x} ${p.y}`;
  }, `M${W / 2} -26`);
  const pine = (x: number, y: number, s: number) => <Path key={`${x}-${y}`} d={`M${x} ${y - 50 * s}l${14 * s} ${22 * s}h${-6 * s}l${12 * s} ${20 * s}h${-17 * s}v${8 * s}h${-6 * s}v${-8 * s}h${-17 * s}l${12 * s} ${-20 * s}h${-6 * s}z`} fill="#fff" fillOpacity={0.16} />;
  return (
    <Document title={title} author="Finders" creator="Finders" producer="Finders" language="en">
      <Page size="A4" style={{ fontFamily: sans(), fontSize: 11, color: "#fff", backgroundColor: color }}>
        <Svg viewBox="0 0 595 842" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
          <Path d="M0 742C110 690 190 760 300 720S500 660 595 716V842H0z" fill="#fff" fillOpacity={0.09} />
          <Path d="M0 792C130 740 240 812 360 772S540 752 595 772V842H0z" fill="#fff" fillOpacity={0.1} />
          {[[48, 770, 1.1], [92, 786, 0.8], [508, 744, 1], [552, 758, 1.3], [468, 772, 0.7], [140, 802, 0.9], [38, 560, 0.8], [560, 520, 0.8]].map(([x, y, s]) => pine(x, y, s))}
          <G transform="translate(372 -18) scale(11)" opacity={0.17}><Shapes list={icon} color="#fff" width={1.4} /></G>
        </Svg>
        <View style={{ paddingHorizontal: 44, paddingTop: 40, height: TOP - 24, fontSize: 11, lineHeight: 1.4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><Mark size={26} /><Text style={{ fontFamily: serif(), fontSize: 17 }}>Finders</Text></View>
          <Text style={{ marginTop: 50, fontSize: 13, fontWeight: 600 }}>{kicker}</Text>
          <Text style={{ marginTop: 6, maxWidth: 450, fontFamily: serif(), fontSize: title.length > 34 ? 36 : title.length > 20 ? 44 : 54, lineHeight: 1.04, letterSpacing: -1 }}>{title}</Text>
          {line ? <Text style={{ marginTop: 14, maxWidth: 400, fontSize: 13, lineHeight: 1.4 }}>{line}</Text> : null}
        </View>
        <Svg viewBox={`0 -26 595 ${841 - TOP + 26}`} style={{ position: "absolute", left: 0, top: TOP - 26, width: W, height: 841 - TOP + 26 }}>
          <Path d={way} fill="none" stroke="#fff" strokeWidth={27} strokeLinecap="round" />
          <Path d={way} fill="none" stroke={ROAD} strokeWidth={22} strokeLinecap="round" />
          <Path d={way} fill="none" stroke="#fff" strokeWidth={1.6} strokeDasharray="8 8" />
          {stops.map((s, n) => <Circle key={n} cx={spot(n).x} cy={spot(n).y} r={17} fill={s.done ? GREEN : PAGE_COLORS[n % 8]} stroke="#fff" strokeWidth={3.5} />)}
          <Circle cx={end.x} cy={end.y} r={21} fill="#f5b301" stroke="#fff" strokeWidth={3.5} />
          <Path d={`M${end.x - 6} ${end.y + 11}v-22h15l-4 6 4 6h-15`} fill="none" stroke="#3d2b00" strokeWidth={2.6} strokeLinejoin="round" />
        </Svg>
        {stops.map((s, n) => {
          const { x, y } = spot(n);
          const left = n % 2 === 0;
          return (
            <View key={n} style={{ position: "absolute", top: TOP + y - 24, left: left ? 20 : x + 26, width: left ? x - 46 : W - x - 46, height: 48, justifyContent: "center" }}>
              <Text style={{ fontWeight: 600, fontSize: 12, lineHeight: 1.2, flexShrink: 0, textAlign: left ? "right" : "left" }}>{s.name}</Text>
              <Text style={{ marginTop: 1.5, fontSize: 9.5, lineHeight: 1.2, flexShrink: 0, textAlign: left ? "right" : "left" }}>{s.note}</Text>
            </View>
          );
        })}
        {stops.map((s, n) => <Text key={n} style={{ position: "absolute", top: TOP + spot(n).y - 9, left: spot(n).x - 17, width: 34, textAlign: "center", fontFamily: serif(), fontSize: 15, lineHeight: 1.2 }}>{n + 1}</Text>)}
        <View style={{ position: "absolute", left: 44, right: 44, bottom: 24, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
          <Text style={{ fontWeight: 600 }}>{part ? `${part} of ${whole} done` : `${whole} steps`}</Text>
          <Text>{today}</Text>
        </View>
      </Page>
      <Page size="A4" style={{ fontFamily: sans(), fontSize: 10, color: INK, paddingTop: 34, paddingBottom: 56 }}>
        <Svg fixed viewBox="0 0 30 842" preserveAspectRatio="none" style={{ position: "absolute", left: 31, top: 0, width: 30, bottom: 0 }}>
          <Rect x={4} y={0} width={22} height={842} fill={ROAD} />
          <Path d="M15 6V842" stroke="#fff" strokeWidth={1.8} strokeDasharray="10 10" />
        </Svg>
        <View fixed style={{ position: "absolute", left: 88, right: 40, bottom: 24, flexDirection: "row", justifyContent: "space-between", borderTop: `0.75pt solid ${LINE}`, paddingTop: 8, fontSize: 8, color: SOFT }}>
          <Link src={window.location.origin} style={{ color: SOFT, textDecoration: "none" }}>Finders, {window.location.host}</Link>
          <Text>{title}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
        </View>
        <View style={{ paddingLeft: 88, paddingRight: 40, fontSize: 10, lineHeight: 1.4 }}>
          {children}
          <View wrap={false} style={{ borderRadius: 12, backgroundColor: "#fff3cf", paddingVertical: 11, paddingHorizontal: 18 }}>
            <Sign fill="#f5b301"><Svg viewBox="0 0 24 24" style={{ width: 17, height: 17 }}><Path d="M6 21V4h13l-3.5 4.5L19 13H6" fill="none" stroke="#3d2b00" strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" /></Svg></Sign>
            <Text style={{ fontFamily: serif(), fontSize: 21, lineHeight: 1.15 }}>Start this week</Text>
            <Text style={{ marginTop: 2 }}>Write down three things you will do. Small ones are fine.</Text>
            {[1, 2, 3].map((n) => <View key={n} style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, height: 21 }}><Text style={{ fontFamily: serif(), fontSize: 14, lineHeight: 1 }}>{n}</Text><View style={{ flex: 1, borderBottom: "1pt solid #b98f1e" }} /></View>)}
          </View>
        </View>
      </Page>
    </Document>
  );
}

/** A round sign standing on the road at the side of the page. */
const Sign = ({ fill, children }: { fill: string; children: ReactNode }) => <View style={{ position: "absolute", left: -60, top: 9, width: 38, height: 38, borderRadius: 19, border: "3pt solid #fff", backgroundColor: fill, alignItems: "center", justifyContent: "center" }}>{children}</View>;

export function Banner({ n, title, note, side, color, above }: { n: number; title: string; note: string; side: string; color: string; above?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 12, backgroundColor: color, color: "#fff", paddingVertical: 12, paddingHorizontal: 18, marginBottom: 9, minHeight: 56 }}>
      <Sign fill={color}><Text style={{ color: "#fff", fontFamily: serif(), fontSize: 18, lineHeight: 1.1 }}>{n}</Text></Sign>
      <View style={{ flex: 1 }}>
        {above ? <Text style={{ fontSize: 9, fontWeight: 600 }}>{above}</Text> : null}
        <Text style={{ fontFamily: serif(), fontSize: 21, lineHeight: 1.15 }}>{title}</Text>
        <Text style={{ marginTop: 2 }}>{note}</Text>
      </View>
      <Text style={{ fontWeight: 600 }}>{side}</Text>
    </View>
  );
}

/** A box to tick, on the screen or with a pen. */
export const Tick = ({ on, color }: { on: boolean; color: string }) => (
  <Svg viewBox="0 0 24 24" style={{ width: 14, height: 14 }}>
    <Rect x={1.5} y={1.5} width={21} height={21} rx={6} fill={on ? GREEN : "#fff"} stroke={on ? GREEN : color} strokeWidth={2.4} />
    {on ? <Path d="M6.5 12.5l4 4 7.5-8.5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /> : null}
  </Svg>
);
