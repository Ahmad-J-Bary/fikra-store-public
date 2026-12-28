import { passwordMessage } from "@/modules/storefront/auth/auth-fields";
import { ApiError } from "@/shared/lib/http";

type Copy = (key: string) => string;

export type PasswordChangeErrors = {
  current?: string;
  next?: string;
  confirm?: string;
  form?: string;
};

export function changePasswordProblems(
  current: string,
  next: string,
  confirm: string,
  t: Copy,
): PasswordChangeErrors {
  const errors: PasswordChangeErrors = {};
  if (!current) errors.current = t("security.currentRequired");
  const nextProblem = passwordMessage(next, t);
  if (nextProblem) errors.next = nextProblem;
  else if (next === current) errors.next = t("security.passwordSame");
  if (!confirm) errors.confirm = t("auth.confirmRequired");
  else if (next !== confirm) errors.confirm = t("security.passwordMismatch");
  return errors;
}

export function changePasswordServerError(error: unknown, t: Copy): PasswordChangeErrors {
  const text = error instanceof Error ? error.message.toLowerCase() : "";
  if (text.includes("wrong current password") || text.includes("current password is required")) {
    return { current: t("security.wrongCurrent") };
  }
  if (text.includes("between 8 and 128")) return { next: t("auth.passwordTooShort") };
  if (text.includes("must be different")) return { next: t("security.passwordSame") };
  if (
    text.includes("too many") ||
    text.includes("كثير") ||
    (error instanceof ApiError && error.code === "too_many_requests")
  ) {
    return { form: t("auth.tooManyAttempts") };
  }
  return { form: t("common.error") };
}
