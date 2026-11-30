"use client";

import { ThemeProvider as NextThemes } from "next-themes";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemes
      attribute="class"
      // Light unless the visitor picks dark (or "system") with the theme toggle.
      defaultTheme="light"
      enableSystem
      storageKey="finders-theme"
      disableTransitionOnChange
    >
      {children}
    </NextThemes>
  );
}
