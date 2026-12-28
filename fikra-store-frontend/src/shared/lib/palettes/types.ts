/** Store palettes — each has independent light and dark tokens (no auto-invert). */

export type Palette = "brand" | "brand2";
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
