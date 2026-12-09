import { useEffect, type CSSProperties, type ReactNode } from "react";
import { useApp } from "@/lib/app-state";
import { storeThemeStyle } from "@/lib/palettes";
import { cn } from "@/lib/utils";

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

  // Paint the page canvas too, so overscroll and the area behind the shell
  // follow the store theme instead of the fixed light :root fallback.
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const previousRoot = root.style.backgroundColor;
    const previousBody = body.style.backgroundColor;
    const previousColor = body.style.color;
    root.style.backgroundColor = background;
    body.style.backgroundColor = background;
    body.style.color = foreground;
    return () => {
      root.style.backgroundColor = previousRoot;
      body.style.backgroundColor = previousBody;
      body.style.color = previousColor;
    };
  }, [background, foreground]);

  return (
    <div
      data-store-theme
      data-palette={theme.palette}
      data-mode={theme.mode}
      style={style}
      className={cn("min-h-screen bg-background text-foreground", theme.mode === "dark" && "dark")}
    >
      {children}
    </div>
  );
}
