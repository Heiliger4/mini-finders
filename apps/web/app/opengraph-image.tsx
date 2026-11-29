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
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#080d1a",
          backgroundImage:
            "radial-gradient(circle at 50% 40%, rgba(16, 185, 129, 0.25), rgba(9, 13, 22, 0.95) 75%)",
          fontFamily: "sans-serif",
          color: "white",
          position: "relative",
        }}
      >
        {/* Glowing Ambient Backdrop Aura */}
        <div
          style={{
            position: "absolute",
            width: "360px",
            height: "360px",
            borderRadius: "999px",
            backgroundColor: "rgba(16, 185, 129, 0.3)",
            filter: "blur(80px)",
          }}
        />

        {/* Centerpiece Logo Element */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "28px",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoSrc}
            alt="Finders Logo"
            style={{
              width: "180px",
              height: "180px",
              objectFit: "contain",
            }}
          />
        </div>

        {/* Brand Wordmark & Title */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
            textAlign: "center",
          }}
        >
          <span
            style={{
              fontSize: "64px",
              fontWeight: 900,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            Finders
          </span>
          <p
            style={{
              fontSize: "26px",
              fontWeight: 600,
              color: "#94a3b8",
              margin: 0,
              maxWidth: "800px",
            }}
          >
            Discover Fully Funded International Scholarships & Fellowships
          </p>
        </div>

        {/* Feature Badges */}
        <div
          style={{
            display: "flex",
            gap: "16px",
            marginTop: "36px",
          }}
        >
          <div
            style={{
              padding: "10px 22px",
              borderRadius: "999px",
              backgroundColor: "rgba(16, 185, 129, 0.15)",
              border: "1px solid rgba(16, 185, 129, 0.4)",
              fontSize: "16px",
              fontWeight: 700,
              color: "#34d399",
            }}
          >
            ⚡ Verified Catalogue
          </div>
          <div
            style={{
              padding: "10px 22px",
              borderRadius: "999px",
              backgroundColor: "rgba(56, 189, 248, 0.15)",
              border: "1px solid rgba(56, 189, 248, 0.4)",
              fontSize: "16px",
              fontWeight: 700,
              color: "#38bdf8",
            }}
          >
            🤖 AI Application Advisor
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

