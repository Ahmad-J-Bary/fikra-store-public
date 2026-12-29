import { useLayoutEffect } from "react";
import { useApp } from "@/shared/lib/app-state";
import { fikraThemeDataset, storeThemeStyle } from "@/shared/lib/palettes";
import { themePreset } from "@/shared/lib/app-types";

/** Apply the current surface theme on the document so portals match the page. */
export function ThemeRoot() {
  const { theme, hydrated } = useApp();
  const tokens = storeThemeStyle(theme);
  const styleKey = JSON.stringify(tokens);
  const background = tokens["--background"] ?? "";
  const foreground = tokens["--foreground"] ?? "";
  const mode = theme.mode;
  const preset = themePreset(theme);
  const palette = theme.palette;

  useLayoutEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    const body = document.body;
    const entries = Object.entries(JSON.parse(styleKey) as Record<string, string>);
    for (const [key, value] of entries) root.style.setProperty(key, value);
    root.dataset["mode"] = mode;
    root.dataset["preset"] = preset;
    const themeId = fikraThemeDataset(palette);
    if (themeId) root.dataset["theme"] = themeId;
    else delete root.dataset["theme"];
    root.classList.toggle("dark", mode === "dark");
    root.style.backgroundColor = background;
    body.style.backgroundColor = background;
    body.style.color = foreground;
  }, [hydrated, styleKey, mode, preset, palette, background, foreground]);

  return null;
}
