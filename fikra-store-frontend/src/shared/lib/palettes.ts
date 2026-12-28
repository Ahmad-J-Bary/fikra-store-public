import type { Mode, Palette, PaletteTokens, ThemeColors } from "./palettes/types";
import { BRAND_DARK, BRAND_LIGHT } from "./palettes/brand";
import { BRAND2_DARK, BRAND2_LIGHT } from "./palettes/brand2";

export type { Mode, Palette, PaletteTokens, ThemeColors };

export const PALETTES: Record<Palette, Record<Mode, PaletteTokens>> = {
  brand: { light: BRAND_LIGHT, dark: BRAND_DARK },
  brand2: { light: BRAND2_LIGHT, dark: BRAND2_DARK },
};

export const PALETTE_KEYS: Palette[] = ["brand", "brand2"];

const DEFAULT_PALETTE: Palette = "brand";

/** Maps removed palette keys and unknown values onto the default فكرة theme. */
export function normalizePalette(palette?: string): Palette {
  if (palette === "brand" || palette === "brand2") return palette;
  return DEFAULT_PALETTE;
}

export function isFikraBrandChrome(palette?: string): boolean {
  return palette === "brand" || palette === "brand2";
}

export function fikraThemeDataset(palette?: string): "fikra-brand" | "fikra-brand2" | undefined {
  if (palette === "brand") return "fikra-brand";
  if (palette === "brand2") return "fikra-brand2";
  return undefined;
}

export function paletteTokens(palette: Palette, mode: Mode): PaletteTokens {
  const key = normalizePalette(palette);
  const entry = PALETTES[key];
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
  const palette = normalizePalette(theme.palette);
  const colors =
    mode === "light"
      ? resolveThemeColors(palette, "light", theme.colorsLight)
      : resolveThemeColors(palette, "dark", theme.colorsDark);
  return { ...theme, palette, mode, colors };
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

/** Drop stale colours from another palette; keep intentional admin tweaks on the same palette. */
export function resolveThemeColors(
  palette: Palette,
  mode: Mode,
  stored?: ThemeColors,
): ThemeColors {
  const seed = paletteColors(palette, mode);
  if (!stored) return seed;
  const foreign =
    stored.background.toLowerCase() === paletteColors("brand", mode).background.toLowerCase() &&
    palette !== "brand";
  const foreign2 =
    stored.background.toLowerCase() === paletteColors("brand2", mode).background.toLowerCase() &&
    palette !== "brand2";
  if (foreign || foreign2) return seed;
  return { ...seed, ...stored };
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
  const palette = normalizePalette(theme.palette);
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