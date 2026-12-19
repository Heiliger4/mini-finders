import { ImageResponse } from "next/og";
import { getAppUrl } from "@/lib/url";
import fs from "fs";
import path from "path";

export const alt = "Finders - Discover Fully Funded Scholarships & Fellowships";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function getLogoSrc(): string {
  try {
    const candidatePaths = [
      path.join(process.cwd(), "public", "logo.png"),
      path.join(process.cwd(), "apps", "web", "public", "logo.png"),
    ];
    for (const p of candidatePaths) {
      if (fs.existsSync(/*turbopackIgnore: true*/ p)) {
        const fileBuffer = fs.readFileSync(/*turbopackIgnore: true*/ p);
        return `data:image/png;base64,${fileBuffer.toString("base64")}`;
      }
    }
  } catch (err) {
    console.error("Error reading logo file for OG image:", err);
  }
  return `${getAppUrl()}/logo.png`;
}

export default async function Image() {
  const logoSrc = getLogoSrc();

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#ebf2fb",
          padding: "72px 80px",
          fontFamily: "sans-serif",
          color: "#13203a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc} alt="" style={{ width: "84px", height: "84px", objectFit: "contain" }} />
          <span style={{ fontSize: "44px", fontWeight: 700, letterSpacing: "-0.02em" }}>Finders</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <span style={{ fontSize: "76px", fontWeight: 700, letterSpacing: "-0.035em", lineHeight: 1.06, maxWidth: "980px" }}>
            Find the scholarship that pays for your degree
          </span>
          <span style={{ fontSize: "30px", color: "#475571" }}>
            Funded programmes worldwide, with the official apply link on every one.
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

