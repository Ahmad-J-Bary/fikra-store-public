import { useEffect, type CSSProperties, type ReactNode } from "react";
import { useApp } from "@/shared/lib/app-state";
import { storeThemeStyle } from "@/shared/lib/palettes";
import { themePreset } from "@/shared/lib/app-types";
import { cn } from "@/shared/lib/utils";

/**
 * Applies the store-level theme (tokens only, no hardcoded colours in components).
 * The admin area never uses this wrapper.
 */
export function StoreTheme({ children }: { children: ReactNode }) {
  const { theme } = useApp();
  const tokens = storeThemeStyle(theme);
  const style = tokens as CSSProperties;
  const background = tokens["--background"] ?? "";
  const foreground = tokens["--foreground"] ?? "";
  const mode = theme.mode;
  const preset = themePreset(theme);

  // Put the tokens on the root element too: menus, dialogs and pickers open in
  // portals outside this wrapper and must get the same light/dark tokens.
  const styleKey = JSON.stringify(tokens);
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const previousRoot = root.style.backgroundColor;
    const previousBody = body.style.backgroundColor;
    const previousColor = body.style.color;
    const entries = Object.entries(JSON.parse(styleKey) as Record<string, string>);
    const previousVars = entries.map(([key]) => root.style.getPropertyValue(key));
    const hadDark = root.classList.contains("dark");
    const previousMode = root.dataset["mode"];
    const previousPreset = root.dataset["preset"];
    const previousTheme = root.dataset["theme"];
    for (const [key, value] of entries) root.style.setProperty(key, value);
    root.dataset["mode"] = mode;
    root.dataset["preset"] = preset;
    if (theme.palette === "brand") root.dataset["theme"] = "fikra-brand";
    else delete root.dataset["theme"];
    root.classList.toggle("dark", mode === "dark");
    root.style.backgroundColor = background;
    body.style.backgroundColor = background;
    body.style.color = foreground;
    return () => {
      entries.forEach(([key], index) => {
        const old = previousVars[index];
        if (old) root.style.setProperty(key, old);
        else root.style.removeProperty(key);
      });
      root.classList.toggle("dark", hadDark);
      if (previousMode === undefined) delete root.dataset["mode"];
      else root.dataset["mode"] = previousMode;
      if (previousPreset === undefined) delete root.dataset["preset"];
      else root.dataset["preset"] = previousPreset;
    if (previousTheme === undefined) delete root.dataset["theme"];
    else if (previousTheme) root.dataset["theme"] = previousTheme;
      root.style.backgroundColor = previousRoot;
      body.style.backgroundColor = previousBody;
      body.style.color = previousColor;
    };
  }, [styleKey, mode, preset, background, foreground]);

  return (
    <div
      data-store-theme
      data-palette={theme.palette}
      data-theme={theme.palette === "brand" ? "fikra-brand" : undefined}
      data-mode={theme.mode}
      data-preset={preset}
      style={style}
      className={cn("min-h-screen bg-background text-foreground", theme.mode === "dark" && "dark")}
    >
      {children}
    </div>
  );
}
