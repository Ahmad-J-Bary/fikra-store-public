import { ApiError } from "@/shared/lib/http";

/** Turn API OTP errors into Arabic messages that match the UI language. */
export function otpErrorMessage(error: unknown, t: (key: string) => string): string {
  const text = error instanceof Error ? error.message.toLowerCase() : "";
  if (text.includes("expired") || text.includes("انتهت")) return t("auth.codeExpired");
  if (text.includes("too many") || text.includes("كثير")) return t("auth.tooManyAttempts");
  if (text.includes("wait") || text.includes("انتظار")) return t("auth.cooldown");
  if (text.includes("already used") || text.includes("مسبق")) return t("auth.codeUsed");
  if (text.includes("request a code first") || text.includes("اطلب")) return t("auth.requestCodeFirst");
  if (text.includes("not correct") || text.includes("غير صحيح")) return t("auth.wrongCode");
  if (error instanceof ApiError && error.code === "validation_error") return t("auth.wrongCode");
  return t("common.error");
}
