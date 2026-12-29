import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { User } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  authDescribedBy,
  authInputClass,
  compactErrors,
  emailMessage,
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
  authFooterClass,
  authFormClass,
  authPageClass,
  authSubmitClass,
  authTitleClass,
} from "@/modules/storefront/auth/auth-form";
import { api } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { hasStoreAccount } from "@/shared/lib/store-session";
import { EmptyState } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";

export const Route = createFileRoute("/_store/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = search["redirect"];
    return typeof redirect === "string" && redirect ? { redirect } : {};
  },
  head: () => ({ meta: [{ title: "تسجيل الدخول | متجر فكرة" }] }),
  component: LoginPage,
});

function LoginPage() {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [focusToken, setFocusToken] = useState(0);
  const [busy, setBusy] = useState(false);

  const afterLogin = (role: string) => {
    toast.success(t("common.signIn"));
    if (redirect) {
      void navigate({ to: redirect });
      return;
    }
    if (role === "marketer") {
      void navigate({ to: "/marketer" });
      return;
    }
    void navigate({ to: "/account", search: { tab: "profile" } });
  };

  useEffect(() => {
    if (!app.sessionChecked) return;
    if (!hasStoreAccount(app) && !app.marketerSignedIn) return;
    if (redirect) {
      void navigate({ to: redirect });
      return;
    }
    if (app.marketerSignedIn && !hasStoreAccount(app)) {
      void navigate({ to: "/marketer" });
      return;
    }
    void navigate({ to: "/account", search: { tab: "profile" } });
  }, [app.marketerSignedIn, app.sessionChecked, navigate, redirect, app.role, app.customer]);

  const submit = async () => {
    const next = compactErrors([
      ["email", emailMessage(email, t)],
      ["password", passwordMessage(password, t)],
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
      const result = await api.login(email.trim(), password, remember);
      if (result.user.role === "marketer") {
        await app.refreshProgramSession();
        afterLogin("marketer");
        return;
      }
      if (result.user.role !== "customer") {
        await (result.user.role === "admin" ? api.adminLogout() : api.logout());
        setAttempted(true);
        setErrors({ form: t("auth.wrongCredentials") });
        setFocusToken((value) => value + 1);
        return;
      }
      app.signInCustomer({
        name: result.user.fullName || "عميل",
        phone: result.user.phone,
        email: result.user.email,
      });
      afterLogin("customer");
    } catch (err) {
      const mapped = serverAuthMessage(err, t);
      setAttempted(true);
      setErrors({ [mapped.field]: mapped.message });
      setFocusToken((value) => value + 1);
    } finally {
      setBusy(false);
    }
  };

  if (hasStoreAccount(app)) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState
          icon={<User className="size-6" />}
          title={app.customer.name}
          body={app.customer.email || app.customer.phone}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/account"
                search={{ tab: "profile" }}
                className="inline-flex min-h-11 items-center rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground"
              >
                {t("account.title")}
              </Link>
              <button
                type="button"
                onClick={() => {
                  app.signOut();
                  toast.success(t("common.signOut"));
                }}
                className="inline-flex min-h-11 items-center rounded-2xl border bg-surface px-4 text-sm font-bold"
              >
                {t("common.signOut")}
              </button>
            </div>
          }
        />
      </div>
    );
  }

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
          items={
            attempted
              ? problemItems(errors, {
                  email: "login-email",
                  password: "login-password",
                })
              : []
          }
          focusToken={focusToken}
        />
        <AuthField id="login-email" label={t("auth.email")} required error={errors.email}>
          <Input
            id="login-email"
            type="email"
            value={email}
            onChange={(event) => {
              const value = event.target.value;
              setEmail(value);
              if (errors.email || errors.form) {
                setErrors((prev) => setFieldError(prev, "email", emailMessage(value, t)));
              }
            }}
            onBlur={() => setErrors((prev) => setFieldError(prev, "email", emailMessage(email, t)))}
            className={authInputClass(Boolean(errors.email), "ltr-iso")}
            autoComplete="email"
            placeholder={t("auth.emailPlaceholder")}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={authDescribedBy("login-email", errors.email)}
          />
        </AuthField>
        <AuthField id="login-password" label={t("auth.password")} required error={errors.password}>
          <PasswordInput
            id="login-password"
            value={password}
            onChange={(value) => {
              setPassword(value);
              if (errors.password || errors.form) {
                setErrors((prev) => setFieldError(prev, "password", passwordMessage(value, t)));
              }
            }}
            onBlur={() =>
              setErrors((prev) => setFieldError(prev, "password", passwordMessage(password, t)))
            }
            show={show}
            onToggleShow={() => setShow((value) => !value)}
            invalid={Boolean(errors.password)}
            autoComplete="current-password"
            placeholder={t("auth.passwordPlaceholder")}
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
          {busy ? t("common.loading") : t("common.signIn")}
        </Button>
        <Link
          to="/forgot-password"
          className="inline-flex min-h-11 items-center justify-center text-sm font-bold text-primary underline-offset-4 hover:underline"
        >
          {t("auth.forgotPassword")}
        </Link>
        <div className={authFooterClass}>
          <p>{t("auth.noAccount")}</p>
          <Link
            to="/register"
            search={redirect ? { redirect } : {}}
            className="mt-2 inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline"
          >
            {t("auth.createAccountNew")}
          </Link>
        </div>
      </form>
    </div>
  );
}
