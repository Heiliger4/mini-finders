import { ImageResponse } from "next/og";
import fs from "node:fs";
import path from "node:path";
import { getAppUrl } from "@/lib/url";

// Link-preview cards (WhatsApp, Telegram, LinkedIn, X, Facebook). One drawing for the
// whole site: the brand, a large title, and up to three facts.

export const OG_SIZE = { width: 1200, height: 630 };

const svg = (body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="480" height="480">${body}</svg>`)}`;

const LENS = (color: string) =>
  `<circle cx="22" cy="21.5" r="12.8" fill="none" stroke="${color}" stroke-width="4.2"/><path d="M31.8 31.3l7.2 7.2" stroke="${color}" stroke-width="5.2" stroke-linecap="round"/><path d="M18.4 27.8V15.6h8M18.4 21.6h6.2" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;

const LOGO = svg(
  `<defs><linearGradient id="g" x1="4" y1="0" x2="44" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#3B8BFF"/><stop offset="1" stop-color="#1442BE"/></linearGradient></defs><rect width="48" height="48" rx="12" fill="url(#g)"/>${LENS("#fff")}`,
);
const WATERMARK = svg(LENS("#d3e4f9"));

// The working directory is apps/web locally and may be the repo root on the server.
function font(file: string) {
  for (const dir of [process.cwd(), path.join(process.cwd(), "apps", "web")]) {
    const full = path.join(/*turbopackIgnore: true*/ dir, "assets", "og", file);
    if (fs.existsSync(full)) return fs.readFileSync(full);
  }
  return null;
}

function fonts() {
  const list = [
    { name: "Serif", weight: 500 as const, data: font("serif-500.woff") },
    { name: "Inter", weight: 500 as const, data: font("inter-500.woff") },
    { name: "Inter", weight: 600 as const, data: font("inter-600.woff") },
  ];
  return list.flatMap((f) => (f.data ? [{ ...f, data: f.data, style: "normal" as const }] : []));
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}\u2026` : text);

export function ogCard({
  eyebrow,
  title,
  text,
  facts = [],
  badge,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  facts?: { label: string; value: string }[];
  badge?: string;
}) {
  const heading = clip(title, 110);
  const size = heading.length > 80 ? 52 : heading.length > 50 ? 62 : 76;
  const host = getAppUrl().replace(/^https?:\/\//, "");
  const loaded = fonts();
  // Long facts need the whole row; the preview shows the address under the card anyway.
  const room = facts.reduce((n, f) => n + Math.max(Math.min(f.value.length, 28), f.label.length) + 4, 0) < 52;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          padding: "56px 64px 52px",
          backgroundColor: "#e9f2fc",
          color: "#101b33",
          fontFamily: "Inter",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={WATERMARK} alt="" width={860} height={860} style={{ position: "absolute", right: -220, top: -120 }} />

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} alt="" width={64} height={64} />
            <div style={{ display: "flex", fontFamily: "Serif", fontSize: 42, letterSpacing: "-0.02em" }}>Finders</div>
          </div>
          {badge ? (
            <div style={{ display: "flex", backgroundColor: "#ffffff", color: "#146848", fontSize: 25, fontWeight: 600, padding: "12px 22px", borderRadius: 12 }}>
              {badge}
            </div>
          ) : (
            <div style={{ display: "flex" }} />
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: 990 }}>
          {eyebrow ? <div style={{ display: "flex", fontSize: 28, color: "#1a4cc4", fontWeight: 600, marginBottom: 18 }}>{clip(eyebrow, 64)}</div> : null}
          <div style={{ display: "flex", fontFamily: "Serif", fontSize: size, lineHeight: 1.08, letterSpacing: "-0.025em" }}>{heading}</div>
          {text ? <div style={{ display: "flex", fontSize: 30, lineHeight: 1.4, color: "#45536e", marginTop: 24, maxWidth: 860 }}>{clip(text, 130)}</div> : null}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", borderTop: "2px solid #c3d7ee", paddingTop: 26 }}>
          <div style={{ display: "flex", gap: 52 }}>
            {facts.map((f) => (
              <div key={f.label} style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 22, color: "#5a6984" }}>{f.label}</div>
                <div style={{ display: "flex", fontSize: 29, fontWeight: 600, marginTop: 6 }}>{clip(f.value, 28)}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#45536e" }}>{room ? host : ""}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, ...(loaded.length ? { fonts: loaded } : {}) },
  );
}
