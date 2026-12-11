import { useLayoutEffect, useState } from "react";
import { webDarkTheme, webLightTheme, type Theme as FluentTheme } from "@fluentui/react-components";

export type Theme = "light" | "dark";
const KEY = "sbd-theme";

// Writes every Fluent token as a CSS variable on <html>, so Tailwind classes, the body canvas
// and anything portaled outside the FluentProvider all read the same theme.
function applyTokens(t: FluentTheme) {
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(t)) root.setProperty(`--${k}`, String(v));
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains("dark") ? "dark" : "light",
  );
  const fluentTheme = theme === "dark" ? webDarkTheme : webLightTheme;
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    applyTokens(fluentTheme);
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* storage unavailable; theme still applies for this session */
    }
  }, [theme, fluentTheme]);
  return { theme, fluentTheme, toggle: () => setTheme((t) => (t === "dark" ? "light" : "dark")) };
}
