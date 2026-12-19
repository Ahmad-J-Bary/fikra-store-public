import type { Mode, Palette, PaletteTokens, ThemeColors } from "./palettes/types";
import { BRAND_DARK, BRAND_LIGHT } from "./palettes/brand";
import { SAGE_DARK, SAGE_LIGHT } from "./palettes/forest";
import { LIME_DARK, LIME_LIGHT } from "./palettes/signature";
import { WARM_DARK, WARM_LIGHT } from "./palettes/warm";

export type { Mode, Palette, PaletteTokens, ThemeColors };

export const PALETTES: Record<Palette, Record<Mode, PaletteTokens>> = {
  signature: { light: LIME_LIGHT, dark: LIME_DARK },
  warm: { light: WARM_LIGHT, dark: WARM_DARK },
  forest: { light: SAGE_LIGHT, dark: SAGE_DARK },
  brand: { light: BRAND_LIGHT, dark: BRAND_DARK },
};

export const PALETTE_KEYS: Palette[] = ["signature", "warm", "forest", "brand"];

export function paletteTokens(palette: Palette, mode: Mode): PaletteTokens {
  const entry = PALETTES[palette] ?? PALETTES.signature;
  return entry[mode] ?? entry.light;
}

/** Resolve a stored theme onto one light/dark mode without changing the other mode's colours. */
export function themeForMode<
  T extends {
    palette?: Palette;
    colors: ThemeColors;
    colorsLight?: ThemeColors;
    colorsDark?: ThemeColors;
  },
>(theme: T, mode: Mode): T & { mode: Mode; colors: ThemeColors } {
  const palette = theme.palette ?? "signature";
  const colors =
    mode === "light"
      ? (theme.colorsLight ?? paletteColors(palette, "light"))
      : (theme.colorsDark ?? paletteColors(palette, "dark"));
  return { ...theme, mode, colors };
}

/** Seed the editable colour values from a palette + mode. */
export function paletteColors(palette: Palette, mode: Mode): ThemeColors {
  const tokens = paletteTokens(palette, mode);
  return {
    primary: tokens.brand,
    secondary: tokens.surface2,
    accent: tokens.brandSoft,
    background: tokens.bg,
    text: tokens.text,
  };
}

/* ------------------------------------------------------------------ colour maths */
function hexToRgb(hex: string): [number, number, number] {
  let value = hex.replace("#", "").trim();
  if (value.length === 3) {
    value = value
      .split("")
      .map((char) => char + char)
      .join("");
  }
  const num = Number.parseInt(value.slice(0, 6), 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function luminance(hex: string) {
  const channels = hexToRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** Readable foreground for a filled colour (used for buttons and badges). */
export function readableInk(hex: string, dark = "#1D2820", light = "#F7F8F2") {
  return luminance(hex) > 0.35 ? dark : light;
}

function withAlpha(hex: string, alpha: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function shift(hex: string, amount: number) {
  const [r, g, b] = hexToRgb(hex);
  const move = (channel: number) =>
    Math.max(0, Math.min(255, Math.round(channel + (amount / 100) * 255)));
  return `#${[move(r), move(g), move(b)]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** Every CSS variable the storefront needs, resolved from palette + mode. */
export function storeThemeStyle(theme: {
  palette?: Palette;
  mode?: Mode;
  colors: ThemeColors;
}): Record<string, string> {
  const palette = theme.palette ?? "signature";
  const mode = theme.mode ?? "light";
  const tokens = paletteTokens(palette, mode);
  const { colors } = theme;
  const dark = mode === "dark";

  const surface = tokens.surface;
  const line = tokens.line;

  const shadow1 = dark ? "0 9px 28px rgba(0, 0, 0, 0.18)" : "0 8px 24px rgba(20, 35, 27, 0.055)";
  const shadow2 = dark ? "0 22px 55px rgba(0, 0, 0, 0.278)" : "0 18px 48px rgba(20, 35, 27, 0.102)";
  const shadow3 = "0 6px 18px rgba(0, 0, 0, 0.12)";

  const hover =
    colors.primary.toLowerCase() === tokens.brand.toLowerCase()
      ? tokens.brandHover
      : shift(colors.primary, dark ? 12 : -10);
  const accentForeground =
    colors.accent.toLowerCase() === tokens.brandSoft.toLowerCase()
      ? tokens.softInk
      : readableInk(colors.accent, tokens.softInk);

  return {
    "--background": colors.background,
    "--foreground": colors.text,
    "--surface": surface,
    "--surface-raised": surface,
    "--surface-muted": tokens.surface2,
    "--surface-3": tokens.surface3,
    "--card": surface,
    "--card-foreground": colors.text,
    "--popover": surface,
    "--popover-foreground": colors.text,
    "--muted": tokens.surface2,
    "--muted-foreground": tokens.muted,
    "--border": line,
    "--input": line,
    "--primary": colors.primary,
    "--primary-hover": hover,
    "--primary-foreground": readableInk(colors.primary, tokens.brandInk),
    "--primary-text": tokens.softInk,
    "--secondary": colors.secondary,
    "--secondary-foreground": colors.text,
    "--accent": colors.accent,
    "--accent-foreground": accentForeground,
    "--ring": tokens.softInk,
    "--success": tokens.success,
    "--success-soft": tokens.successSoft,
    "--warning": tokens.warning,
    "--warning-soft": tokens.warningSoft,
    "--danger": tokens.danger,
    "--danger-soft": tokens.dangerSoft,
    "--info": tokens.info,
    "--info-soft": tokens.infoSoft,
    "--destructive": tokens.danger,
    "--destructive-foreground": readableInk(tokens.danger),
    "--sidebar": surface,
    "--sidebar-foreground": colors.text,
    "--sidebar-accent": tokens.surface2,
    "--sidebar-accent-foreground": tokens.softInk,
    "--sidebar-border": line,
    "--logo-tile": "#101713",
    "--hero-glow": withAlpha(tokens.brand, dark ? 0.12 : 0.28),
    "--on-success": readableInk(tokens.success),
    "--on-warning": readableInk(tokens.warning),
    "--on-danger": readableInk(tokens.danger),
    "--ink": tokens.ink,
    "--ink-foreground": tokens.inkForeground,
    "--shadow-1": shadow1,
    "--shadow-2": shadow2,
    "--shadow-3": shadow3,
    "--font-store": '"Montserrat", "Tajawal"',
    "--font-display-store": '"Tajawal", "Montserrat"',
  };
}
