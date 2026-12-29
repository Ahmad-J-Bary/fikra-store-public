/** Digits-only phone. `+963 900 000 444` and `963900000444` are the same number. */
export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

const INTL_PHONE_RE = /^\+\d{8,15}$/;

/** International number: `+` then 8–15 digits (E.164 length). */
export function isValidIntlPhone(value: string): boolean {
  return INTL_PHONE_RE.test(value.replace(/[\s-]/g, ""));
}

/** Keep an optional leading `+` and digits only while typing. */
export function sanitizeIntlPhoneInput(raw: string): string {
  let out = "";
  for (const ch of raw) {
    if (ch === "+" && out === "") out = "+";
    else if (ch >= "0" && ch <= "9") out += ch;
  }
  return out;
}

export function normalizeIntlPhone(value: string): string {
  return sanitizeIntlPhoneInput(value.replace(/[\s-]/g, ""));
}