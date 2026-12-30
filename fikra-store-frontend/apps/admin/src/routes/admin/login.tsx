import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { api } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Field } from "@/shared/kit";
import { BrandMark } from "@/shared/brand/BrandMark";
import { StoreTheme } from "@/shared/brand/StoreTheme";
import { storefrontUrl } from "@/shared/lib/storefront-url";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [{ title: "دخول الإدارة | متجر فكرة" }, { name: "robots", content: "noindex, nofollow" }],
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
          void api.logout();
          setError(t("auth.wrongCode"));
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

  return (
    <StoreTheme>
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border bg-card p-6 shadow-card">
          <div className="flex items-center justify-between">
            <BrandMark className="size-12" />
            <a
              href={storefrontUrl("/")}
              className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
              {t("common.viewStore")}
            </a>
          </div>

          <h1 className="mt-4 text-2xl font-black">{t("auth.adminTitle")}</h1>
          <p className="text-sm text-muted-foreground">{t("auth.adminSubtitle")}</p>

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
                  className="absolute inset-e-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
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
        </div>
      </div>
    </StoreTheme>
  );
}
