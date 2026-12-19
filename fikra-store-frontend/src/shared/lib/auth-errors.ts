import { ApiError } from "@/shared/lib/http";

/** Turn API auth errors into Arabic messages that match the UI language. */
export function authErrorMessage(error: unknown, t: (key: string) => string): string {
  const text = error instanceof Error ? error.message.toLowerCase() : "";
  if (text.includes("already registered")) return t("auth.emailTaken");
  if (text.includes("wrong email or password")) return t("auth.wrongCredentials");
  if (text.includes("between 8 and 128") || text.includes("password")) return t("auth.passwordTooShort");
  if (text.includes("valid email")) return t("auth.emailInvalid");
  if (text.includes("phone")) return t("checkout.phoneInvalid");
  if (text.includes("reset link") || text.includes("reset token")) return t("auth.resetInvalid");
  if (text.includes("too many") || text.includes("كثير")) return t("auth.tooManyAttempts");
  if (error instanceof ApiError && error.code === "too_many_requests") return t("auth.tooManyAttempts");
  if (error instanceof ApiError && error.code === "unauthorized") return t("auth.wrongCredentials");
  return t("common.error");
}
