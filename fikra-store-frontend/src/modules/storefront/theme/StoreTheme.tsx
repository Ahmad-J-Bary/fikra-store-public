import type { CSSProperties, ReactNode } from "react";
import { useApp } from "@/shared/lib/app-state";
import { storeThemeStyle } from "@/shared/lib/palettes";
import { themePreset } from "@/shared/lib/app-types";
import { cn } from "@/shared/lib/utils";

/**
 * Applies the current surface theme tokens to this wrapper.
 * Document tokens are owned by ThemeRoot so a mode change does not flash the previous theme.
 */
export function StoreTheme({ children }: { children: ReactNode }) {
  const { theme } = useApp();
  const tokens = storeThemeStyle(theme);
  const style = tokens as CSSProperties;
  const preset = themePreset(theme);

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
