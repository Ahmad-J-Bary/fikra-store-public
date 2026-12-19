import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  authDescribedBy,
  authInputClass,
  compactErrors,
  emailMessage,
  problemItems,
  serverAuthMessage,
  setFieldError,
  type AuthErrors,
} from "@/modules/storefront/auth/auth-fields";
import {
  AuthField,
  FormProblems,
  authFormClass,
  authPageClass,
  authSubmitClass,
  authTitleClass,
} from "@/modules/storefront/auth/auth-form";
import { api } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export const Route = createFileRoute("/_store/forgot-password")({
  head: () => ({ meta: [{ title: "نسيت كلمة المرور | متجر فكرة" }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const app = useApp();
  const { t } = app;
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<AuthErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [focusToken, setFocusToken] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [resetUrl, setResetUrl] = useState<string | null>(null);

  const submit = async () => {
    const next = compactErrors([["email", emailMessage(email, t)]]);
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
      const result = await api.forgotPassword(email.trim());
      setSent(true);
      setResetUrl(result.resetUrl ?? null);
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
      <form
        className={authFormClass}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <h1 className={authTitleClass}>{t("auth.customerTitle")}</h1>
        <FormProblems
          title={t("auth.formProblems")}
          items={attempted ? problemItems(errors, { email: "forgot-email" }) : []}
          focusToken={focusToken}
        />
        <AuthField id="forgot-email" label={t("auth.email")} required error={errors.email}>
          <Input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(event) => {
              const value = event.target.value;
              setEmail(value);
              if (errors.email)
                setErrors((prev) => setFieldError(prev, "email", emailMessage(value, t)));
            }}
            onBlur={() => setErrors((prev) => setFieldError(prev, "email", emailMessage(email, t)))}
            className={authInputClass(Boolean(errors.email), "ltr-iso")}
            autoComplete="email"
            placeholder={t("auth.emailPlaceholder")}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={authDescribedBy("forgot-email", errors.email)}
          />
        </AuthField>
        {sent && (
          <p className="rounded-xl bg-success-soft px-4 py-3 text-sm font-bold leading-normal text-success">
            {t("auth.forgotSent")}
          </p>
        )}
        {resetUrl && (
          <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm font-bold leading-normal">
            {t("auth.devResetLink")}{" "}
            <a
              href={resetUrl}
              className="ltr-iso break-all text-primary underline-offset-4 hover:underline"
            >
              {resetUrl}
            </a>
          </p>
        )}
        <Button type="submit" disabled={busy} className={authSubmitClass}>
          {busy ? t("common.loading") : t("auth.forgotSubmit")}
        </Button>
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center justify-center text-sm font-bold text-primary underline-offset-4 hover:underline"
        >
          {t("auth.backToLogin")}
        </Link>
      </form>
    </div>
  );
}
