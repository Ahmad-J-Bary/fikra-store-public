import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { otpErrorMessage } from "@/shared/lib/otp-errors";
import { cn } from "@/shared/lib/utils";
import { EmptyState, Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";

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

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(app.customer?.name ?? "");
  const [phone, setPhone] = useState(app.customer?.phone ?? "+963");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const afterLogin = () => {
    toast.success(t("common.signIn"));
    void navigate({ to: redirect || "/account" });
  };

  const sendCode = async () => {
    if (!/^\+?\d{8,15}$/.test(phone.replace(/[\s-]/g, ""))) {
      setError(t("checkout.phoneInvalid"));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const sent = await api.requestOtp(phone);
      setCode("");
      setDevCode(sent.code ?? null);
      setStep(2);
      toast.success(`${t("auth.otpSent")} ${phone}`);
    } catch (err) {
      setError(otpErrorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (code.trim().length !== 6) {
      setError(t("auth.wrongCode"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await api.verifyOtp(phone, code.trim());
      app.signInCustomer({ name: name.trim() || result.user.fullName || "عميل", phone });
      afterLogin();
    } catch (err) {
      setError(otpErrorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  if (app.role === "customer" && app.customer) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState
          icon={<User className="size-6" />}
          title={app.customer.name}
          body={app.customer.phone}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                to="/account"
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
    <div className="mx-auto max-w-md px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("auth.customerTitle")}</span>
      </nav>

      <h1 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">
        {t("auth.customerTitle")}
      </h1>
      <p className="text-sm text-muted-foreground">{t("auth.phoneHint")}</p>

      <div className="mt-5 rounded-3xl border bg-card p-4">
        {step === 1 ? (
          <div className="grid gap-3">
            <Field label={t("common.name")} htmlFor="login-name">
              <Input
                id="login-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-11"
                placeholder={t("common.name")}
              />
            </Field>
            <Field label={t("common.phone")} htmlFor="login-phone" error={error ?? undefined}>
              <Input
                id="login-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="tel"
                className="ltr-iso h-11"
                placeholder="+963 9xx xxx xxx"
                autoComplete="tel"
              />
            </Field>
            <Button onClick={sendCode} disabled={busy} className="h-11 rounded-xl font-extrabold">
              {busy ? t("auth.sending") : t("auth.sendCode")}
            </Button>
          </div>
        ) : (
          <div className="grid gap-3">
            <p className="text-sm font-bold">
              {t("auth.otpSent")} <span className="ltr-iso">{phone}</span>
            </p>
            <div className="grid gap-1.5">
              <span className="text-sm font-bold">{t("auth.otpTitle")}</span>
              <InputOTP
                maxLength={6}
                value={code}
                onChange={setCode}
                containerClassName="justify-start"
                aria-label={t("auth.otpTitle")}
              >
                <InputOTPGroup className="ltr-iso">
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className="size-11 rounded-lg border-y border-s first:border-s"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {devCode ? (
                <p className="rounded-xl bg-surface-muted px-3 py-2 text-sm font-bold">
                  {t("auth.otpDevCode")} <span className="ltr-iso">{devCode}</span>
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">{t("auth.otpDemo")}</p>
              )}
              {error && (
                <p role="alert" className="text-xs font-bold text-danger">
                  {error}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={verify} disabled={busy} className="h-11 rounded-xl font-extrabold">
                {t("auth.verify")}
              </Button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-11 px-3 text-sm font-bold text-primary underline-offset-4 hover:underline"
              >
                {t("auth.changeNumber")}
              </button>
            </div>
            <button
              type="button"
              onClick={() => void sendCode()}
              disabled={busy}
              className="min-h-9 text-xs font-bold text-muted-foreground underline-offset-4 hover:underline"
            >
              {t("auth.resend")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
