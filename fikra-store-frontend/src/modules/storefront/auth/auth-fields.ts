import { ApiError } from "@/shared/lib/http";
import { isValidIntlPhone } from "@/shared/lib/phone";
import { cn } from "@/shared/lib/utils";

export type AuthFieldName = "name" | "email" | "phone" | "password" | "confirm" | "form";
export type AuthErrors = Partial<Record<AuthFieldName, string>>;

type Copy = (key: string) => string;

export function emailProblem(email: string): "empty" | "invalid" | null {
  const value = email.trim();
  if (!value) return "empty";
  if (!value.includes("@") || value.startsWith("@") || value.endsWith("@") || /\s/.test(value)) {
    return "invalid";
  }
  return null;
}

export function phoneProblem(phone: string): "empty" | "invalid" | null {
  const normalized = phone.replace(/[\s-]/g, "");
  if (!normalized || normalized === "+") return "empty";
  if (!isValidIntlPhone(normalized)) return "invalid";
  return null;
}

export function passwordProblem(password: string): "empty" | "short" | null {
  if (!password) return "empty";
  if (password.length < 8 || password.length > 128) return "short";
  return null;
}

export function confirmProblem(password: string, confirm: string): "empty" | "mismatch" | null {
  if (!confirm) return "empty";
  if (password !== confirm) return "mismatch";
  return null;
}

export function nameMessage(name: string, t: Copy): string | null {
  return name.trim() ? null : t("auth.nameRequired");
}

export function emailMessage(email: string, t: Copy): string | null {
  const problem = emailProblem(email);
  if (problem === "empty") return t("auth.emailRequired");
  if (problem === "invalid") return t("auth.emailInvalid");
  return null;
}

export function phoneMessage(phone: string, t: Copy): string | null {
  const problem = phoneProblem(phone);
  if (problem === "empty") return t("auth.phoneRequired");
  if (problem === "invalid") return t("checkout.phoneInvalid");
  return null;
}

export function passwordMessage(password: string, t: Copy): string | null {
  const problem = passwordProblem(password);
  if (problem === "empty") return t("auth.passwordRequired");
  if (problem === "short") return t("auth.passwordTooShort");
  return null;
}

export function confirmMessage(password: string, confirm: string, t: Copy): string | null {
  const problem = confirmProblem(password, confirm);
  if (problem === "empty") return t("auth.confirmRequired");
  if (problem === "mismatch") return t("auth.passwordMismatch");
  return null;
}

export function compactErrors(entries: [AuthFieldName, string | null][]): AuthErrors {
  const next: AuthErrors = {};
  for (const [field, message] of entries) {
    if (message) next[field] = message;
  }
  return next;
}

export function setFieldError(
  prev: AuthErrors,
  field: AuthFieldName,
  message: string | null,
): AuthErrors {
  const next = { ...prev };
  if (message) next[field] = message;
  else delete next[field];
  delete next.form;
  return next;
}

export function problemItems(
  errors: AuthErrors,
  ids: Partial<Record<AuthFieldName, string>>,
): { id: string; message: string }[] {
  const order: AuthFieldName[] = ["name", "email", "phone", "password", "confirm", "form"];
  return order.flatMap((field) => {
    const message = errors[field];
    if (!message) return [];
    return [{ id: ids[field] ?? field, message }];
  });
}

/** Map an API failure onto the field the shopper can fix. */
export function serverAuthMessage(
  error: unknown,
  t: Copy,
): { field: AuthFieldName; message: string } {
  const text = error instanceof Error ? error.message.toLowerCase() : "";
  if (error instanceof ApiError && error.code === "too_many_requests") {
    return { field: "form", message: t("auth.tooManyAttempts") };
  }
  if (text.includes("already registered")) return { field: "email", message: t("auth.emailTaken") };
  if (text.includes("valid email")) return { field: "email", message: t("auth.emailInvalid") };
  if (text.includes("phone")) return { field: "phone", message: t("checkout.phoneInvalid") };
  if (text.includes("full name")) return { field: "name", message: t("auth.nameRequired") };
  if (text.includes("wrong email or password")) {
    return { field: "form", message: t("auth.wrongCredentials") };
  }
  if (error instanceof ApiError && error.code === "unauthorized") {
    return { field: "form", message: t("auth.wrongCredentials") };
  }
  if (text.includes("between 8 and 128")) {
    return { field: "password", message: t("auth.passwordTooShort") };
  }
  if (text.includes("reset link") || text.includes("reset token")) {
    return { field: "form", message: t("auth.resetInvalid") };
  }
  if (text.includes("too many") || text.includes("كثير")) {
    return { field: "form", message: t("auth.tooManyAttempts") };
  }
  return { field: "form", message: t("common.error") };
}

export function authInputClass(invalid: boolean, extra?: string) {
  return cn(
    "h-12 rounded-xl px-3 text-base leading-normal md:text-base",
    extra,
    invalid && "border-danger focus-visible:ring-danger",
  );
}

export function authDescribedBy(id: string, error?: string, hint?: string | boolean) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
