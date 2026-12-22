import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appDir = path.dirname(fileURLToPath(import.meta.url));

// Uploaded images are served from the R2 bucket's public URL; let next/image load them.
function r2Pattern() {
  try {
    const raw = process.env.R2_PUBLIC_BASE_URL;
    if (!raw) return [];
    const url = new URL(raw);
    return [{ protocol: url.protocol.replace(":", "") as "http" | "https", hostname: url.hostname }];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  // Vercel packages the app itself; standalone is only for self-hosting with Docker.
  output: process.env.VERCEL ? undefined : "standalone",
  outputFileTracingRoot: path.join(appDir, "../.."),
  transpilePackages: ["@finders/shared"],
  // The API is compiled by tsc (NestJS needs decorator metadata) and loaded as plain
  // Node modules instead of being bundled into the route.
  serverExternalPackages: ["@finders/api", "@prisma/client", ".prisma/client", "@nestjs/core", "@nestjs/common", "@nestjs/platform-express"],
  outputFileTracingIncludes: {
    // Fonts for the link-preview cards (lib/og-card.tsx), read from disk when a card is drawn.
    "/**/opengraph-image*": ["./assets/og/*"],
    "/api/[...path]": [
      "../../packages/api/dist/**/*",
      "../../node_modules/.pnpm/@prisma+client*/node_modules/.prisma/client/**/*",
      "../../node_modules/.pnpm/@prisma+client*/node_modules/@prisma/client/**/*",
    ],
  },
  images: {
    qualities: [70, 75],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [16, 32, 48, 64, 96, 128],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "flagcdn.com" },
      { protocol: "https", hostname: "pub-fabc85ce1c8f4816b5dab58904811689.r2.dev" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "lh4.googleusercontent.com" },
      { protocol: "https", hostname: "lh5.googleusercontent.com" },
      { protocol: "https", hostname: "lh6.googleusercontent.com" },
      { protocol: "https", hostname: "*.r2.dev" },
      ...r2Pattern(),
    ],
  },
  // Responses are gzip-compressed by the Next server (on by default; stated so it is not turned off by accident).
  compress: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        // The logo and icons in public/ rarely change: let browsers keep them for a day
        // and refresh them in the background for a week, instead of re-checking on every page.
        source: "/:file(logo-192.png|logo.png|share.jpg|favicon.ico)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Links shared before the picture changed still ask for the old address.
      { source: "/opengraph-image", destination: "/share.jpg", permanent: false },
      { source: "/reset-password", destination: "/auth/reset", permanent: true },
      { source: "/auth/reset-password", destination: "/auth/reset", permanent: true },
      { source: "/scholarships/:id", destination: "/scholarship/:id", permanent: true },
      { source: "/creators", destination: "/counsellors", permanent: true },
      { source: "/manager/:userId", destination: "/counsellors/:userId", permanent: true },
      { source: "/guide/:slug", destination: "/guides/:slug", permanent: true },
      // Career pages that moved out of Finders (to the runsh project). Old links land on the
      // closest scholarship page instead of a 404.
      { source: "/guidance/roadmap", destination: "/guidance/timeline", permanent: true },
      { source: "/guidance/test", destination: "/student-guidance", permanent: true },
      { source: "/guidance/career-audit", destination: "/student-guidance", permanent: true },
      { source: "/guidance/change-direction", destination: "/guidance/fellowships", permanent: true },
      { source: "/guidance/find-a-job", destination: "/guidance/fellowships", permanent: true },
      { source: "/guidance/choose-a-field", destination: "/student-guidance", permanent: true },
      { source: "/professional-guidance", destination: "/guidance/fellowships", permanent: true },
      { source: "/careers/:path*", destination: "/student-guidance", permanent: true },
      { source: "/programmes", destination: "/build-profile", permanent: true },
      { source: "/for-schools", destination: "/student-guidance", permanent: true },
      { source: "/for-companies", destination: "/student-guidance", permanent: true },
      { source: "/your-own-test", destination: "/become-a-counsellor", permanent: true },
      { source: "/guidance/study-abroad", destination: "/guidance/timeline#papers", permanent: true },
      { source: "/guidance/funded-study", destination: "/guidance/fellowships", permanent: true },
      { source: "/t/:code", destination: "/student-guidance", permanent: false },
    ];
  },
};

export default nextConfig;
