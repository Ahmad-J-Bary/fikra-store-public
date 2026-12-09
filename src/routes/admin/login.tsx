import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { DEMO_OTP } from "@/lib/store-config";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/kit";
import { BrandMark } from "@/components/store/Chrome";
import { StoreTheme } from "@/components/theme/StoreTheme";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "دخول الإدارة | متجر فكرة" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = () => {
    setError(null);
    if (password.length < 8) {
      setError(t("auth.passwordTooShort"));
      return;
    }
    setLoading(true);
    const email = identifier.includes("@") ? identifier.trim() : `${identifier.trim()}@fikra.store`;
    api
      .login(email, password)
      .then((result) => {
        if (result.user.role !== "admin") {
          setError(t("auth.wrongCode"));
          return;
        }
        if (app.twoStep) {
          setNeedCode(true);
          return;
        }
        app.signInAdmin();
        toast.success(t("auth.verified"));
        void navigate({ to: "/admin" });
      })
      .catch((error: unknown) => {
        setError(error instanceof Error ? error.message : t("auth.wrongCode"));
      })
      .finally(() => setLoading(false));
  };

  const verify = () => {
    if (code !== DEMO_OTP) {
      setError(t("auth.wrongCode"));
      return;
    }
    app.signInAdmin();
    toast.success(t("auth.verified"));
    void navigate({ to: "/admin" });
  };

  return (
    <StoreTheme>
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border bg-card p-6 shadow-card">
          <div className="flex items-center justify-between">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <BrandMark />
            </span>
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
              {t("common.viewStore")}
            </Link>
          </div>

          <h1 className="mt-4 text-2xl font-black">{t("auth.adminTitle")}</h1>
          <p className="text-sm text-muted-foreground">{t("auth.adminSubtitle")}</p>

          {!needCode ? (
            <form
              className="mt-5 grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <Field label={t("auth.phoneOrUser")} htmlFor="admin-user" required>
                <Input
                  id="admin-user"
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="admin@fikra.store"
                  autoComplete="username"
                  className="h-11"
                />
              </Field>

              <Field
                label={t("auth.password")}
                htmlFor="admin-pass"
                required
                error={error ?? undefined}
              >
                <div className="relative">
                  <Input
                    id="admin-pass"
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    className="h-11 pe-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    aria-label={show ? t("auth.hidePassword") : t("auth.showPassword")}
                    className="absolute end-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                  >
                    {show ? (
                      <EyeOff className="size-4" aria-hidden />
                    ) : (
                      <Eye className="size-4" aria-hidden />
                    )}
                  </button>
                </div>
              </Field>

              <Button
                type="submit"
                disabled={loading}
                className="h-12 rounded-2xl text-base font-extrabold"
              >
                {loading ? t("common.loading") : t("common.signIn")}
              </Button>
            </form>
          ) : (
            <form
              className="mt-5 grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                verify();
              }}
            >
              <div className="flex items-center gap-2 rounded-xl bg-info-soft p-3 text-xs font-bold text-info">
                <ShieldCheck className="size-4" aria-hidden />
                {t("auth.twoStepBody")}
              </div>
              <Field label={t("auth.otpTitle")} error={error ?? undefined} hint={t("auth.otpDemo")}>
                <Input
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="ltr-iso h-11 text-center text-lg tracking-[0.5em]"
                  placeholder="000000"
                />
              </Field>
              <Button type="submit" className="h-12 rounded-2xl text-base font-extrabold">
                {t("auth.verify")}
              </Button>
              <button
                type="button"
                className="min-h-10 text-sm font-bold text-muted-foreground underline-offset-4 hover:underline"
              >
                {t("auth.recoveryCode")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNeedCode(false);
                  setCode("");
                  setError(null);
                }}
                className="min-h-10 text-sm font-bold text-primary"
              >
                {t("common.back")}
              </button>
            </form>
          )}
        </div>
      </div>
    </StoreTheme>
  );
}
