/** Digits-only phone. `+963 900 000 444` and `963900000444` are the same number. */
export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}
