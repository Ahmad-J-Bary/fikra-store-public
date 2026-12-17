/** Common product color presets shown to the admin when adding a product color. */
export const COLOR_PRESETS: { name: string; hex: string }[] = [
  { name: "أسود", hex: "#111111" },
  { name: "أبيض", hex: "#FFFFFF" },
  { name: "رمادي", hex: "#6B7280" },
  { name: "فضي", hex: "#CBD5E1" },
  { name: "أحمر", hex: "#EF4444" },
  { name: "عنابي", hex: "#9F1239" },
  { name: "برتقالي", hex: "#F97316" },
  { name: "ذهبي", hex: "#D4A017" },
  { name: "أصفر", hex: "#FACC15" },
  { name: "أخضر", hex: "#22C55E" },
  { name: "أخضر داكن", hex: "#166534" },
  { name: "زيتوني", hex: "#65A30D" },
  { name: "تركوازي", hex: "#14B8A6" },
  { name: "سماوي", hex: "#0EA5E9" },
  { name: "أزرق", hex: "#2563EB" },
  { name: "كحلي", hex: "#1E3A8A" },
  { name: "بنفسجي", hex: "#7C3AED" },
  { name: "وردي", hex: "#EC4899" },
  { name: "بني", hex: "#8B5A2B" },
  { name: "بيج", hex: "#D9C7A7" },
];

export function isValidHex(value: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value);
}

export function normalizeHex(value: string): string {
  const raw = value.trim().replace(/^#/, "").replace(/[^0-9a-fA-F]/g, "");
  if (raw.length === 3) {
    return `#${raw
      .split("")
      .map((ch) => ch + ch)
      .join("")
      .toUpperCase()}`;
  }
  return raw ? `#${raw.slice(0, 6).toUpperCase()}` : "";
}
