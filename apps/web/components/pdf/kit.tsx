"use client";

// The site's own PDF builder: every file a person downloads is drawn here, not by the browser's print window.
import type { ReactElement, ReactNode } from "react";
import { Circle, Document, Font, Link, Page, Path, pdf, Rect, Svg, Text, View, type DocumentProps } from "@react-pdf/renderer";

export const INK = "#101b33";
export const SOFT = "#56637a";
export const LINE = "#d5deeb";
export const BLUE = "#1949c8";
export const CANVAS = "#edf4fc";

const file = (name: string) => `${window.location.origin}/fonts/${name}.woff`;
let ready = false;
function fonts() {
  if (ready) return;
  ready = true;
  for (const s of ["latin", "latin-ext", "cyrillic"]) {
    Font.register({ family: `sans-${s}`, fonts: [{ src: file(`inter-${s}-400-normal`) }, { src: file(`inter-${s}-600-normal`), fontWeight: 600 }, { src: file(`inter-${s}-400-italic`), fontStyle: "italic" }] });
    Font.register({ family: `serif-${s}`, src: file(`source-serif-4-${s}-500-normal`) });
  }
  // This script has no italics, so the upright letters stand in.
  Font.register({ family: "ethiopic", fonts: [{ src: file("noto-sans-ethiopic-ethiopic-400-normal") }, { src: file("noto-sans-ethiopic-ethiopic-400-normal"), fontStyle: "italic" }, { src: file("noto-sans-ethiopic-ethiopic-600-normal"), fontWeight: 600 }] });
  Font.registerHyphenationCallback((word) => (word.length > 45 ? word.match(/.{1,20}/g)! : [word]));
}

// Letters outside English need more font files. They load only when the text has them.
let more: string[] = [];
const family = (kind: "sans" | "serif") => [`${kind}-latin`, ...more.map((m) => (m === "ethiopic" ? m : `${kind}-${m}`))];
export const sans = () => family("sans") as unknown as string;
export const serif = () => family("serif") as unknown as string;

/** Draws the file and gives it to the person. `words` is everything people typed that may appear in it. */
export async function savePdf(name: string, words: string, draw: () => ReactElement<DocumentProps>) {
  fonts();
  more = [...(/[\u0100-\u024f\u1e00-\u1eff]/.test(words) ? ["latin-ext"] : []), ...(/[\u0400-\u04ff]/.test(words) ? ["cyrillic"] : []), ...(/[\u1200-\u139f\u2d80-\u2ddf]/.test(words) ? ["ethiopic"] : [])];
  const url = URL.createObjectURL(await pdf(draw()).toBlob());
  const a = Object.assign(document.createElement("a"), { href: url, download: `${name.replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 120)}.pdf` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const full = (href: string) => new URL(href, window.location.origin).href;

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <Svg viewBox="0 0 48 48" style={{ width: size, height: size }}>
      <Rect x={0} y={0} width={48} height={48} rx={12} fill="#2a68e0" />
      <Circle cx={22} cy={21.5} r={12.8} fill="none" stroke="#fff" strokeWidth={4.2} />
      <Path d="M31.8 31.3l7.2 7.2" stroke="#fff" strokeWidth={5.2} strokeLinecap="round" />
      <Path d="M18.4 27.8V15.6h8M18.4 21.6h6.2" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A4 pages with the Finders name on top, or a school's own, and page numbers below. */
export function Sheet({ title, brand, band, children }: { title: string; brand?: { name: string; color: string | null }; /** The coloured opening of the first page. */ band: ReactNode; children: ReactNode }) {
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <Document title={title} author={brand?.name ?? "Finders"} creator="Finders" producer="Finders" language="en">
      {/* Line height stays off the page itself: with it, the library drops the page numbers. */}
      <Page size="A4" style={{ fontFamily: sans(), fontSize: 10, color: INK, paddingTop: 40, paddingBottom: 58 }}>
        <View fixed style={{ position: "absolute", left: 44, right: 44, bottom: 26, flexDirection: "row", justifyContent: "space-between", borderTop: `0.75pt solid ${LINE}`, paddingTop: 8, fontSize: 8, color: SOFT }}>
          <Link src={window.location.origin} style={{ color: SOFT, textDecoration: "none" }}>{brand ? "Test by Finders" : "Finders"}, {window.location.host}</Link>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} />
        </View>
        <View style={{ fontSize: 10, lineHeight: 1.5, backgroundColor: CANVAS, marginTop: -40, paddingTop: 26, paddingHorizontal: 44, paddingBottom: 22, borderTop: `5pt solid ${brand?.color ?? BLUE}`, borderBottom: `1pt solid ${LINE}` }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {!brand && <Mark />}
              <Text style={{ fontFamily: serif(), fontSize: 15 }}>{brand?.name ?? "Finders"}</Text>
            </View>
            <Text style={{ fontSize: 9, color: SOFT }}>{today}</Text>
          </View>
          {band}
        </View>
        <View style={{ fontSize: 10, lineHeight: 1.5, paddingHorizontal: 44, paddingTop: 22 }}>{children}</View>
      </Page>
    </Document>
  );
}

export const Title = ({ children }: { children: ReactNode }) => <Text style={{ fontFamily: serif(), fontSize: 32, lineHeight: 1.12, letterSpacing: -0.5 }}>{children}</Text>;
export const Heading = ({ children }: { children: ReactNode }) => <Text minPresenceAhead={90} style={{ fontFamily: serif(), fontSize: 20, lineHeight: 1.2, marginBottom: 10 }}>{children}</Text>;

export function Bar({ value, color, width = "100%" }: { value: number; color: string; width?: number | string }) {
  return (
    <View style={{ width, height: 6, borderRadius: 3, backgroundColor: "#dfe6f0" }}>
      <View style={{ width: `${Math.max(2, Math.min(100, value))}%`, height: 6, borderRadius: 3, backgroundColor: color }} />
    </View>
  );
}
