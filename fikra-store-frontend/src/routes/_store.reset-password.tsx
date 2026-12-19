import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  compactErrors,
  confirmMessage,
  passwordMessage,
  problemItems,
  serverAuthMessage,
  setFieldError,
  type AuthErrors,
} from "@/modules/storefront/auth/auth-fields";
import {
  AuthField,
  FormProblems,
  PasswordInput,
  authFormClass,
  authPageClass,
  authSubmitClass,
} from "@/modules/storefront/auth/auth-form";
import { api } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { Button } from "@/shared/ui/button";

export const Route = createFileRoute("/_store/reset-password")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => {
    const token = search["token"];
    return typeof token === "string" && token ? { token } : {};
  },
  head: () => ({ meta: [{ title: "تعيين كلمة المرور | متجر فكرة" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const { token } = Route.useSearch();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [focusToken, setFocusToken] = useState(0);
  const [busy, setBusy] = useState(false);
  const passwordHint = t("marketer.passwordHint");
  const shownErrors = token ? errors : { form: t("auth.resetInvalid"), ...errors };

  const submit = async () => {
    if (!token) {
      setAttempted(true);
      setErrors({ form: t("auth.resetInvalid") });
      setFocusToken((value) => value + 1);
      return;
    }
    const next = compactErrors([
      ["password", passwordMessage(password, t)],
      ["confirm", confirmMessage(password, confirm, t)],
    ]);
    if (Object.keys(next).length > 0) {
      setAttempted(true);
      setErrors(next);
      setFocusToken((value) => value + 1);
      return;
    }
    setAttempted(false);
    setErrors({});
    setBusy(true);
    try {
      await api.resetPassword(token, password);
      toast.success(t("auth.resetDone"));
      void navigate({ to: "/login" });
    } catch (err) {
      const mapped = serverAuthMessage(err, t);
      setAttempted(true);
      setErrors({ [mapped.field]: mapped.message });
      setFocusToken((value) => value + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={authPageClass}>
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-sm leading-normal text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("auth.resetTitle")}</span>
      </nav>

      <h1 className="mt-3 text-xl font-black leading-snug sm:text-2xl">{t("auth.resetTitle")}</h1>
      <p className="mt-2 text-sm leading-normal text-muted-foreground">{t("auth.resetHint")}</p>

      <form
        className={`mt-5 ${authFormClass}`}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <FormProblems
          title={t("auth.formProblems")}
          items={
            attempted || !token
              ? problemItems(shownErrors, {
                  password: "reset-password",
                  confirm: "reset-confirm",
                })
              : []
          }
          focusToken={focusToken}
        />
        <AuthField
          id="reset-password"
          label={t("auth.password")}
          required
          error={errors.password}
          hint={passwordHint}
        >
          <PasswordInput
            id="reset-password"
            value={password}
            onChange={(value) => {
              setPassword(value);
              if (errors.password || errors.confirm) {
                setErrors((prev) => {
                  const next = setFieldError(prev, "password", passwordMessage(value, t));
                  if (prev.confirm || confirm) {
                    return setFieldError(next, "confirm", confirmMessage(value, confirm, t));
                  }
                  return next;
                });
              }
            }}
            onBlur={() =>
              setErrors((prev) => setFieldError(prev, "password", passwordMessage(password, t)))
            }
            show={show}
            onToggleShow={() => setShow((value) => !value)}
            invalid={Boolean(errors.password)}
            hint={!errors.password}
            autoComplete="new-password"
            placeholder={t("auth.newPasswordPlaceholder")}
            toggleLabel={show ? t("auth.hidePassword") : t("auth.showPassword")}
          />
        </AuthField>
        <AuthField
          id="reset-confirm"
          label={t("auth.confirmPassword")}
          required
          error={errors.confirm}
        >
          <PasswordInput
            id="reset-confirm"
            value={confirm}
            onChange={(value) => {
              setConfirm(value);
              if (errors.confirm) {
                setErrors((prev) =>
                  setFieldError(prev, "confirm", confirmMessage(password, value, t)),
                );
              }
            }}
            onBlur={() =>
              setErrors((prev) =>
                setFieldError(prev, "confirm", confirmMessage(password, confirm, t)),
              )
            }
            show={show}
            onToggleShow={() => setShow((value) => !value)}
            invalid={Boolean(errors.confirm)}
            autoComplete="new-password"
            placeholder={t("auth.confirmPasswordPlaceholder")}
            toggleLabel={show ? t("auth.hidePassword") : t("auth.showPassword")}
          />
        </AuthField>
        <Button type="submit" disabled={busy || !token} className={authSubmitClass}>
          {busy ? t("common.loading") : t("auth.resetSubmit")}
        </Button>
      </form>
    </div>
  );
}
