"use client";

// Replaces the whole document when the root layout itself fails, so it brings its own styles.
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4/opsz.css";
import "./globals.css";
import { ErrorScreen, type ErrorProps } from "@/components/errors/ErrorScreen";
import { useStoredTheme } from "@/components/errors/useStoredTheme";

export default function GlobalError(props: ErrorProps) {
  useStoredTheme();
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground">
        <title>Something went wrong | Finders</title>
        <ErrorScreen {...props} />
      </body>
    </html>
  );
}
