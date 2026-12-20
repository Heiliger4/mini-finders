import { useEffect } from "react";

/** For pages shown without the app around them: follow the theme the person chose. */
export function useStoredTheme() {
  useEffect(() => {
    let theme: string | null = null;
    try {
      theme = localStorage.getItem("finders-theme");
    } catch {}
    const dark = theme === "dark" || ((!theme || theme === "system") && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  }, []);
}
