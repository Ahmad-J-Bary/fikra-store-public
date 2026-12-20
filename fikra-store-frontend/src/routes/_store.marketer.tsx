import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronLeft, Copy, Loader2, LogOut, MessageCircle, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, type MarketerMe } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { Field, Money } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";

export const Route = createFileRoute("/_store/marketer")({
  head: () => ({ meta: [{ title: "برنامج المسوقين | متجر فكرة" }] }),
  component: MarketerPage,
});

type Mode = "login" | "apply";

function commissionKey(status: string): string {
  switch (status) {
    case "pending":
      return "status.commissionPending";
    case "earned":
      return "status.commissionEarned";
    case "paid":
      return "status.commissionPaid";
    case "void":
      return "status.commissionVoid";
    default:
      return "status.commissionNone";
  }
}

function MarketerPage() {
  const app = useApp();
  const { t } = app;

  const [me, setMe] = useState<MarketerMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [remember, setRemember] = useState(true);
  const [fullName, setFullName] = useState("");
  const [instagram, setInstagram] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .marketerMe()
      .then((data) => {
        if (!cancelled) setMe(data);
      })
      .catch(() => {
        /* not signed in as a marketer */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resetForm = () => {
    setError(null);
    setPassword("");
    setConfirm("");
  };

  const submitLogin = () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    void api
      .loginMarketer(email, password, remember)
      .then((data) => {
        setMe(data);
        resetForm();
        void app.refreshProgramSession();
      })
      .catch(() => setError(t("marketer.loginError")))
      .finally(() => setBusy(false));
  };

  const submitApply = () => {
    if (busy) return;
    if (password !== confirm) {
      setError(t("auth.passwordMismatch"));
      return;
    }
    setBusy(true);
    setError(null);
    void api
      .applyMarketer({
        fullName,
        email,
        phone,
        password,
        instagram,
        whatsapp,
        note,
      })
      .then((data) => {
        setMe(data);
        resetForm();
        setFullName("");
        setInstagram("");
        setWhatsapp("");
        setNote("");
        toast.success(t("common.done"));
        void app.refreshProgramSession();
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : t("marketer.applyError")),
      )
      .finally(() => setBusy(false));
  };

  const signOut = () => {
    void api
      .logout()
      .catch(() => {})
      .finally(() => {
        setMe(null);
        setMode("login");
        void app.refreshProgramSession();
      });
  };

  const merchantBlocked = !loading && app.sessionChecked && app.blocksMarketerJoin && !me;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5">
      {!merchantBlocked && (
        <>
          <nav
            aria-label={t("content.home")}
            className="flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link to="/" className="hover:text-foreground">
              {t("content.home")}
            </Link>
            <ChevronLeft className="size-3.5" aria-hidden />
            <span className="font-bold text-foreground">{t("marketer.title")}</span>
          </nav>

          <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-black tracking-tight md:text-3xl">{t("marketer.title")}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{t("marketer.subtitle")}</p>
            </div>
            {me && (
              <button
                type="button"
                onClick={signOut}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold text-danger hover:bg-muted"
              >
                <LogOut className="size-4" aria-hidden />
                {t("common.signOut")}
              </button>
            )}
          </div>
        </>
      )}

      {loading || !app.sessionChecked ? (
        <div className="mt-10 flex justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
        </div>
      ) : app.blocksMarketerJoin && !me ? (
        <div className="mt-8 rounded-3xl border bg-card p-5">
          <h2 className="text-center text-lg font-black">{t("marketer.merchantBlockedTitle")}</h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            {t("marketer.merchantBlockedBody")}
          </p>
          <Link
            to="/merchant"
            className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-5 text-base font-extrabold text-primary-foreground"
          >
            {t("marketer.openMerchant")}
          </Link>
        </div>
      ) : !me ? (
        <>
          <ol className="mt-4 grid gap-1.5 sm:grid-cols-3">
            {[t("marketer.step1"), t("marketer.step2"), t("marketer.step3")].map((step, index) => (
              <li
                key={step}
                className="flex items-center gap-2 rounded-xl bg-surface-muted px-3 py-2 text-xs font-bold"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-black text-primary-foreground">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div className="mt-5 rounded-3xl border bg-card p-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-surface-muted p-1.5">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                aria-pressed={mode === "login"}
                className={cn(
                  "min-h-10 rounded-xl px-3 text-sm font-bold transition",
                  mode === "login"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                {t("marketer.login")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("apply");
                  setError(null);
                }}
                aria-pressed={mode === "apply"}
                className={cn(
                  "min-h-10 rounded-xl px-3 text-sm font-bold transition",
                  mode === "apply"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                {t("marketer.apply")}
              </button>
            </div>

            {mode === "login" ? (
              <form
                className="mt-4 grid gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  submitLogin();
                }}
              >
                <Field label={t("marketer.email")} htmlFor="marketer-login-email">
                  <Input
                    id="marketer-login-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="ltr-iso h-11"
                    placeholder="name@example.com"
                    autoComplete="email"
                  />
                </Field>
                <Field label={t("marketer.password")} htmlFor="marketer-login-pass">
                  <Input
                    id="marketer-login-pass"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-11"
                    autoComplete="current-password"
                    placeholder="••••••••"
                  />
                </Field>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
                  <Checkbox
                    checked={remember}
                    onCheckedChange={(value) => setRemember(value === true)}
                    aria-label={t("marketer.rememberMe")}
                  />
                  {t("marketer.rememberMe")}
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-bold text-primary underline-offset-4 hover:underline"
                >
                  {t("marketer.forgotPassword")}
                </Link>
                {error && (
                  <p role="alert" className="text-xs font-bold text-danger">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  disabled={busy || !email.trim() || !password}
                  className="h-11 rounded-xl font-extrabold"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                  {t("marketer.login")}
                </Button>
              </form>
            ) : (
              <form
                className="mt-4 grid gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  submitApply();
                }}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("marketer.name")} htmlFor="marketer-apply-name" required>
                    <Input
                      id="marketer-apply-name"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      className="h-11"
                      autoComplete="name"
                    />
                  </Field>
                  <Field label={t("marketer.email")} htmlFor="marketer-apply-email" required>
                    <Input
                      id="marketer-apply-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="ltr-iso h-11"
                      autoComplete="email"
                    />
                  </Field>
                </div>
                <Field label={t("marketer.phone")} htmlFor="marketer-apply-phone" required>
                  <Input
                    id="marketer-apply-phone"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    inputMode="tel"
                    className="ltr-iso h-11"
                    placeholder="+963 9xx xxx xxx"
                    autoComplete="tel"
                  />
                </Field>
                <Field
                  label={t("marketer.password")}
                  htmlFor="marketer-apply-pass"
                  hint={t("marketer.passwordHint")}
                  required
                >
                  <Input
                    id="marketer-apply-pass"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-11"
                    autoComplete="new-password"
                  />
                </Field>
                <Field label={t("marketer.confirmPassword")} htmlFor="marketer-apply-confirm" required>
                  <Input
                    id="marketer-apply-confirm"
                    type="password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    className="h-11"
                    autoComplete="new-password"
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t("marketer.instagram")} htmlFor="marketer-apply-ig">
                    <Input
                      id="marketer-apply-ig"
                      value={instagram}
                      onChange={(event) => setInstagram(event.target.value)}
                      className="ltr-iso h-11"
                      placeholder="@account"
                    />
                  </Field>
                  <Field label={t("marketer.whatsapp")} htmlFor="marketer-apply-wa">
                    <Input
                      id="marketer-apply-wa"
                      value={whatsapp}
                      onChange={(event) => setWhatsapp(event.target.value)}
                      inputMode="tel"
                      className="ltr-iso h-11"
                    />
                  </Field>
                </div>
                <Field label={t("marketer.note")} htmlFor="marketer-apply-note">
                  <Input
                    id="marketer-apply-note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    className="h-11"
                  />
                </Field>
                {error && (
                  <p role="alert" className="text-xs font-bold text-danger">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  disabled={
                    busy ||
                    !fullName.trim() ||
                    !email.trim() ||
                    !phone.trim() ||
                    password.length < 8 ||
                    confirm.length < 8
                  }
                  className="h-11 rounded-xl font-extrabold"
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <UserPlus className="size-4" aria-hidden />
                  )}
                  {t("marketer.apply")}
                </Button>
              </form>
            )}
          </div>
        </>
      ) : me.status === "pending" ? (
        <div role="status" className="mt-5 rounded-3xl border bg-card p-5 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <Loader2 className="size-5" aria-hidden />
          </span>
          <h2 className="mt-3 font-black">{t("marketer.pendingTitle")}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {t("marketer.pendingBody")}
          </p>
        </div>
      ) : me.status === "rejected" ? (
        <div role="status" className="mt-5 rounded-3xl border bg-danger-soft p-5 text-center">
          <h2 className="font-black text-danger">{t("marketer.rejectedTitle")}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-danger">{t("marketer.rejectedBody")}</p>
        </div>
      ) : me.status === "suspended" ? (
        <div role="status" className="mt-5 rounded-3xl border bg-warning-soft p-5 text-center">
          <h2 className="font-black text-warning">{t("marketer.suspendedTitle")}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-warning">
            {t("marketer.suspendedBody")}
          </p>
        </div>
      ) : (
        <>
          <section className="mt-5 rounded-3xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-muted-foreground">{t("marketer.myCode")}</p>
                <p className="ltr-iso mt-1 text-3xl font-black tracking-widest">{me.code}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(me.code)
                      .then(() => toast.success(t("marketer.copied")))
                      .catch(() => toast.error(t("common.error")));
                  }}
                  className="h-11 rounded-xl font-extrabold"
                >
                  <Copy className="size-4" aria-hidden />
                  {t("marketer.copy")}
                </Button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    t("marketer.shareText", { code: me.code }),
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-success px-4 text-sm font-bold text-on-success"
                >
                  <MessageCircle className="size-4" aria-hidden />
                  {t("marketer.shareWhatsapp")}
                </a>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl bg-surface-muted p-3 text-sm">
                <span className="block text-xs text-muted-foreground">
                  {t("marketer.customerDiscount")}
                </span>
                <span className="ltr-iso text-lg font-black">{me.customerDiscountPct}%</span>
              </div>
              <div className="rounded-2xl bg-surface-muted p-3 text-sm">
                <span className="block text-xs text-muted-foreground">
                  {t("marketer.myCommission")}
                </span>
                <span className="ltr-iso text-lg font-black">{me.commissionPct}%</span>
              </div>
            </div>
          </section>

          <section className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[
              { label: t("marketer.statsOrders"), value: <span className="ltr-iso">{me.stats.ordersCount}</span> },
              { label: t("marketer.statsSales"), value: <Money usd={me.stats.ordersTotalUsd} /> },
              { label: t("marketer.statsPending"), value: <Money usd={me.stats.pendingUsd} /> },
              { label: t("marketer.statsEarned"), value: <Money usd={me.stats.earnedUsd} /> },
              { label: t("marketer.statsPaid"), value: <Money usd={me.stats.paidUsd} /> },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border bg-card p-3">
                <p className="text-[11px] font-bold text-muted-foreground">{item.label}</p>
                <p className="mt-1 text-base font-black">{item.value}</p>
              </div>
            ))}
          </section>

          <section className="mt-4">
            <h2 className="font-black">{t("marketer.ordersTitle")}</h2>
            {me.orders.length === 0 ? (
              <div className="mt-2 rounded-2xl border bg-card p-5 text-center">
                <p className="text-sm font-bold">{t("marketer.ordersEmpty")}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("marketer.ordersEmptyBody")}
                </p>
              </div>
            ) : (
              <ul className="mt-2 grid gap-2">
                {me.orders.map((order) => (
                  <li
                    key={order.no}
                    className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-3 text-sm"
                  >
                    <span className="ltr-iso font-black">{order.no}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold">
                      {t(`status.${order.status}`)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {app.date(order.createdAt)}
                    </span>
                    <span className="ms-auto font-bold">
                      <Money usd={order.totalUsd} />
                    </span>
                    <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-bold text-success">
                      <Money usd={order.commissionUsd} />
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-bold",
                        order.commissionStatus === "paid"
                          ? "bg-success-soft text-success"
                          : order.commissionStatus === "void"
                            ? "bg-muted text-muted-foreground"
                            : "bg-accent text-accent-foreground",
                      )}
                    >
                      {order.commissionStatus === "paid" && (
                        <Check className="me-1 inline size-3" aria-hidden />
                      )}
                      {t(commissionKey(order.commissionStatus))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
