import { useLayoutEffect, useState } from "react";
import { createDarkTheme, createLightTheme, type BrandVariants, type Theme as FluentTheme } from "@fluentui/react-components";

export type Theme = "light" | "dark";

// RSM brand as a Fluent brand ramp: navy 00153D at 30, RSM blue 009CDE at 100,
// light blue E3F4FB at 160. Every step on the path between them is a navy-to-blue blend.
export const rsmBrand: BrandVariants = {
  10: "#000a1f",
  20: "#00102f",
  30: "#00153d",
  40: "#00214f",
  50: "#002e63",
  60: "#003d79",
  70: "#004f92",
  80: "#0063a8",
  90: "#0079bf",
  100: "#009cde",
  110: "#2cace3",
  120: "#55bce8",
  130: "#7dcbed",
  140: "#a3daf2",
  150: "#c8e8f7",
  160: "#e3f4fb",
};

// RSM palette beyond the blues: navy body text and gray 63666A secondary text in light,
// and RSM green 3F9C35 for success outlines. All pairs clear WCAG AA in both themes.
const rsmGreen = "#3f9c35";
export const rsmLightTheme: FluentTheme = {
  ...createLightTheme(rsmBrand),
  colorNeutralForeground1: "#00153d",
  colorNeutralForeground3: "#63666a",
  colorPaletteGreenBorder2: rsmGreen,
};
export const rsmDarkTheme: FluentTheme = {
  ...createDarkTheme(rsmBrand),
  // Fluent's guidance for custom brands in dark mode: lift brand text two steps.
  colorBrandForeground1: rsmBrand[110],
  colorBrandForeground2: rsmBrand[120],
  colorPaletteGreenBorder2: rsmGreen,
};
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
  const fluentTheme = theme === "dark" ? rsmDarkTheme : rsmLightTheme;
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
