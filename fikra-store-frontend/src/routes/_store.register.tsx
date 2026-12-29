import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  authDescribedBy,
  compactErrors,
  confirmMessage,
  emailMessage,
  nameMessage,
  passwordMessage,
  phoneMessage,
  problemItems,
  serverAuthMessage,
  setFieldError,
  authInputClass,
  type AuthErrors,
} from "@/modules/storefront/auth/auth-fields";
import {
  AuthField,
  FormProblems,
  PasswordInput,
  authFooterClass,
  authFormClass,
  authPageClass,
  authSubmitClass,
  authTitleClass,
} from "@/modules/storefront/auth/auth-form";
import { api } from "@/shared/lib/api";
import { sanitizeIntlPhoneInput } from "@/shared/lib/phone";
import { useApp } from "@/shared/lib/app-state";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";

export const Route = createFileRoute("/_store/register")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = search["redirect"];
    return typeof redirect === "string" && redirect ? { redirect } : {};
  },
  head: () => ({ meta: [{ title: "إنشاء حساب | متجر فكرة" }] }),
  component: RegisterPage,
});

function RegisterPage() {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+963");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [focusToken, setFocusToken] = useState(0);
  const [busy, setBusy] = useState(false);

  const passwordHint = t("marketer.passwordHint");

  const submit = async () => {
    const next = compactErrors([
      ["name", nameMessage(fullName, t)],
      ["email", emailMessage(email, t)],
      ["phone", phoneMessage(phone, t)],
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
      const result = await api.register(
        email.trim(),
        password,
        fullName.trim(),
        phone.trim(),
        remember,
      );
      app.signInCustomer({
        name: result.user.fullName || fullName.trim(),
        phone: result.user.phone,
        email: result.user.email,
      });
      toast.success(t("auth.createAccount"));
      if (redirect) {
        void navigate({ to: redirect });
        return;
      }
      void navigate({ to: "/account", search: { tab: "profile" } });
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
        <h1 className={authTitleClass}>{t("auth.registerTitle")}</h1>
        <FormProblems
          title={t("auth.formProblems")}
          items={
            attempted
              ? problemItems(errors, {
                  name: "register-name",
                  email: "register-email",
                  phone: "register-phone",
                  password: "register-password",
                  confirm: "register-confirm",
                })
              : []
          }
          focusToken={focusToken}
        />
        <AuthField id="register-name" label={t("auth.fullName")} required error={errors.name}>
          <Input
            id="register-name"
            value={fullName}
            onChange={(event) => {
              const value = event.target.value;
              setFullName(value);
              if (errors.name)
                setErrors((prev) => setFieldError(prev, "name", nameMessage(value, t)));
            }}
            onBlur={() =>
              setErrors((prev) => setFieldError(prev, "name", nameMessage(fullName, t)))
            }
            className={authInputClass(Boolean(errors.name))}
            autoComplete="name"
            placeholder={t("auth.namePlaceholder")}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={authDescribedBy("register-name", errors.name)}
          />
        </AuthField>
        <AuthField id="register-email" label={t("auth.email")} required error={errors.email}>
          <Input
            id="register-email"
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
            aria-describedby={authDescribedBy("register-email", errors.email)}
          />
        </AuthField>
        <AuthField id="register-phone" label={t("common.phone")} required error={errors.phone}>
          <Input
            id="register-phone"
            value={phone}
            onChange={(event) => {
              const value = sanitizeIntlPhoneInput(event.target.value);
              setPhone(value);
              if (errors.phone)
                setErrors((prev) => setFieldError(prev, "phone", phoneMessage(value, t)));
            }}
            onBlur={() => setErrors((prev) => setFieldError(prev, "phone", phoneMessage(phone, t)))}
            inputMode="tel"
            className={authInputClass(Boolean(errors.phone), "ltr-iso")}
            autoComplete="tel"
            placeholder={t("auth.phonePlaceholder")}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={authDescribedBy("register-phone", errors.phone)}
          />
        </AuthField>
        <AuthField
          id="register-password"
          label={t("auth.password")}
          required
          error={errors.password}
          hint={passwordHint}
        >
          <PasswordInput
            id="register-password"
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
          id="register-confirm"
          label={t("auth.confirmPassword")}
          required
          error={errors.confirm}
        >
          <PasswordInput
            id="register-confirm"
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
        <label className="flex min-h-12 cursor-pointer items-center gap-3 text-sm font-bold leading-normal">
          <Checkbox
            checked={remember}
            onCheckedChange={(value) => setRemember(value === true)}
            aria-label={t("auth.rememberMe")}
          />
          {t("auth.rememberMe")}
        </label>
        <Button type="submit" disabled={busy} className={authSubmitClass}>
          {busy ? t("common.loading") : t("auth.createAccount")}
        </Button>
        <div className={authFooterClass}>
          <p>{t("auth.hasAccount")}</p>
          <Link
            to="/login"
            search={redirect ? { redirect } : {}}
            className="mt-2 inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline"
          >
            {t("common.signIn")}
          </Link>
        </div>
      </form>
    </div>
  );
}
