"use client";

import { ThemeProvider as NextThemes } from "next-themes";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemes
      attribute="class"
      // Light unless the visitor picks dark with the theme button. There is no "system" mode.
      defaultTheme="light"
      enableSystem={false}
      storageKey="finders-theme"
      disableTransitionOnChange
    >
      {children}
    </NextThemes>
  );
}
