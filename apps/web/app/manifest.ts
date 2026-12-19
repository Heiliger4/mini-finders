import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Finders",
    short_name: "Finders",
    description: "Search fully funded scholarships and track your applications.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#e9f2fc",
    icons: [
      { src: "/logo-192.png", sizes: "192x192", type: "image/png" },
      { src: "/logo.png", sizes: "1024x1024", type: "image/png" },
    ],
  };
}
