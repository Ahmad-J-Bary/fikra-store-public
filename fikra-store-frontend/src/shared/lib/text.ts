/**
 * Arabic-aware normalization for search: strips diacritics and tatweel,
 * folds alef forms, ta marbuta/ha and alef maqsura/ya.
 */
export function normalizeArabic(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}
