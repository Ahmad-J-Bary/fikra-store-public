/**
 * FIKRA STORE design system v2 — three palettes, each with an independent
 * light and dark token set. Never auto-invert light values for dark.
 * Source: FIKRA-STORE-Design-System-v2-final.md
 */

export type Palette = "signature" | "warm" | "forest" | "brand";
export type Mode = "light" | "dark";

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
}

export interface PaletteTokens {
  bg: string;
  surface: string;
  surface2: string;
  surface3: string;
  /** Dark panel colour (announcement bar, footer, badges). */
  ink: string;
  /** Text/icons over the ink panel — the brand fill in the reference design. */
  inkForeground: string;
  /** Body text over the page background. */
  text: string;
  muted: string;
  line: string;
  brand: string;
  brandHover: string;
  brandSoft: string;
  brandInk: string;
  softInk: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
}

const LIME_LIGHT: PaletteTokens = {
  bg: "#F6F7F1",
  surface: "#FFFFFF",
  surface2: "#F0F2E8",
  surface3: "#E6EBDD",
  ink: "#1D2825",
  inkForeground: "#D8E34F",
  text: "#1D2825",
  muted: "#5C6A60",
  line: "#DEE4D8",
  brand: "#D8E34F",
  brandHover: "#C9D740",
  brandSoft: "#EFF3C4",
  brandInk: "#1D2820",
  softInk: "#3F501A",
  success: "#267C5B",
  successSoft: "#E1F2E8",
  warning: "#986119",
  warningSoft: "#F8EDCF",
  danger: "#B74D45",
  dangerSoft: "#FAE7E4",
  info: "#3C6B8A",
  infoSoft: "#E5EFF6",
};

const LIME_DARK: PaletteTokens = {
  bg: "#111916",
  surface: "#19221E",
  surface2: "#202B25",
  surface3: "#2A372F",
  ink: "#DDEB61",
  inkForeground: "#1C2515",
  text: "#F1F5EA",
  muted: "#AAB6A9",
  line: "#35443B",
  brand: "#DDEB61",
  brandHover: "#E8F27F",
  brandSoft: "#34401F",
  brandInk: "#1C2515",
  softInk: "#E7EF9D",
  success: "#8BD5AB",
  successSoft: "#1D3A2C",
  warning: "#F1C875",
  warningSoft: "#43361E",
  danger: "#FFAAA0",
  dangerSoft: "#452522",
  info: "#A5D0EE",
  infoSoft: "#203849",
};

const WARM_LIGHT: PaletteTokens = {
  bg: "#F8F5EE",
  surface: "#FFFDF8",
  surface2: "#F1EDE3",
  surface3: "#E8E1D2",
  ink: "#282A25",
  inkForeground: "#DED95C",
  text: "#282A25",
  muted: "#5F6056",
  line: "#E3DDCE",
  brand: "#DED95C",
  brandHover: "#D0CB4D",
  brandSoft: "#F0EDC5",
  brandInk: "#25271D",
  softInk: "#52501C",
  success: "#287454",
  successSoft: "#E3F1E7",
  warning: "#96601B",
  warningSoft: "#F8EDCF",
  danger: "#B74D45",
  dangerSoft: "#FAE7E4",
  info: "#3E6C86",
  infoSoft: "#E6EFF4",
};

const WARM_DARK: PaletteTokens = {
  bg: "#191A16",
  surface: "#22241F",
  surface2: "#2C2F27",
  surface3: "#363A30",
  ink: "#E5E36C",
  inkForeground: "#28291A",
  text: "#F6F3E8",
  muted: "#B7B6A8",
  line: "#41463A",
  brand: "#E5E36C",
  brandHover: "#EEE985",
  brandSoft: "#3D4023",
  brandInk: "#28291A",
  softInk: "#E8E8A8",
  success: "#8BD5AB",
  successSoft: "#1D3A2C",
  warning: "#F1C875",
  warningSoft: "#43361E",
  danger: "#FFAAA0",
  dangerSoft: "#452522",
  info: "#A5D0EE",
  infoSoft: "#203849",
};

const SAGE_LIGHT: PaletteTokens = {
  bg: "#F2F6EF",
  surface: "#FCFEF9",
  surface2: "#E8EFE5",
  surface3: "#DCE7DA",
  ink: "#203028",
  inkForeground: "#C8D96C",
  text: "#203028",
  muted: "#58695F",
  line: "#D8E2D5",
  brand: "#C8D96C",
  brandHover: "#B7CA55",
  brandSoft: "#E8F0CC",
  brandInk: "#21301D",
  softInk: "#46591F",
  success: "#267653",
  successSoft: "#E0F0E6",
  warning: "#95601C",
  warningSoft: "#F7EDCF",
  danger: "#B74D45",
  dangerSoft: "#FAE7E4",
  info: "#3E6B89",
  infoSoft: "#E5EFF5",
};

const SAGE_DARK: PaletteTokens = {
  bg: "#121B17",
  surface: "#1A2821",
  surface2: "#223329",
  surface3: "#2D4033",
  ink: "#D4E77A",
  inkForeground: "#1E2D1D",
  text: "#EFF5E9",
  muted: "#AAB9AB",
  line: "#3A4B3E",
  brand: "#D4E77A",
  brandHover: "#E3F39B",
  brandSoft: "#30442D",
  brandInk: "#1E2D1D",
  softInk: "#DCEBA6",
  success: "#8BD5AB",
  successSoft: "#1D3A2C",
  warning: "#F1C875",
  warningSoft: "#43361E",
  danger: "#FFAAA0",
  dangerSoft: "#452522",
  info: "#A5D0EE",
  infoSoft: "#203849",
};

const BRAND_LIGHT: PaletteTokens = {
  bg: "#F7F7F3",
  surface: "#FFFFFF",
  surface2: "#EFEFE9",
  surface3: "#E6E6DF",
  ink: "#1E1E1C",
  inkForeground: "#FBF200",
  text: "#1E1E1C",
  muted: "#6E7358",
  line: "#E2E2DA",
  brand: "#E6D63A",
  brandHover: "#D4C32E",
  brandSoft: "#FBF200",
  brandInk: "#1E1E1C",
  softInk: "#5A5E5A",
  success: "#2F7A55",
  successSoft: "#E3F1E7",
  warning: "#9A6A1C",
  warningSoft: "#F8EDCF",
  danger: "#B74D45",
  dangerSoft: "#FAE7E4",
  info: "#3E6C86",
  infoSoft: "#E6EFF4",
};

const BRAND_DARK: PaletteTokens = {
  bg: "#141513",
  surface: "#1E1E1C",
  surface2: "#262724",
  surface3: "#2F302C",
  ink: "#FBF200",
  inkForeground: "#1E1E1C",
  text: "#F7F7F3",
  muted: "#E5E6DF",
  line: "#3A3B36",
  brand: "#E6D63A",
  brandHover: "#F0E05A",
  brandSoft: "#3A3B2F",
  brandInk: "#1E1E1C",
  softInk: "#FBF200",
  success: "#8BD5AB",
  successSoft: "#1D3A2C",
  warning: "#F1C875",
  warningSoft: "#43361E",
  danger: "#FFAAA0",
  dangerSoft: "#452522",
  info: "#A5D0EE",
  infoSoft: "#203849",
};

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
    "--font-store":
      palette === "brand"
        ? '"Cairo", "Tajawal", "Almarai", "IBM Plex Sans Arabic"'
        : '"IBM Plex Sans Arabic"',
    "--font-display-store":
      palette === "brand"
        ? '"Montserrat", "Poppins", "Cairo", "Tajawal"'
        : '"IBM Plex Sans Arabic"',
  };
}
