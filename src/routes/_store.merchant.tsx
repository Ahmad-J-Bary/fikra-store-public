import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, ChevronLeft, Clock, Loader2, LogIn, Store, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, type MerchantApplicationState } from "@/lib/api";
import { useApp } from "@/lib/app-state";
import { Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_store/merchant")({
  head: () => ({ meta: [{ title: "انضم كتاجر | متجر فكرة" }] }),
  component: MerchantPage,
});

function tierLabel(t: (key: string) => string, tier: string) {
  return tier === "wholesale"
    ? t("customers.tierWholesale")
    : tier === "half"
      ? t("customers.tierHalf")
      : t("customers.tierRetail");
}

function MerchantPage() {
  const app = useApp();
  const { t } = app;
  const customer = app.role === "customer" ? app.customer : null;
  const phone = customer?.phone ?? "";

  const [data, setData] = useState<MerchantApplicationState | null>(null);
  const [loading, setLoading] = useState(Boolean(phone));
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [storeName, setStoreName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [city, setCity] = useState("");
  const [expectedQuantity, setExpectedQuantity] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!phone) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    api
      .merchantApplication(phone)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        const application = res.application;
        if (application) {
          setStoreName(application.storeName);
          setBusinessType(application.businessType);
          setCity(application.city);
          setExpectedQuantity(application.expectedQuantity);
          setWhatsapp(application.whatsapp || phone);
          setNote(application.note);
        } else {
          setWhatsapp((prev) => prev || phone);
        }
      })
      .catch(() => {
        if (!cancelled) setWhatsapp((prev) => prev || phone);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [phone]);

  const submit = () => {
    if (!customer || busy) return;
    if (
      !storeName.trim() ||
      !businessType.trim() ||
      !city.trim() ||
      !expectedQuantity.trim()
    ) {
      setError(t("merchant.required"));
      return;
    }
    setBusy(true);
    setError(null);
    void api
      .applyMerchant({
        phone: customer.phone,
        fullName: customer.name,
        storeName,
        businessType,
        city,
        expectedQuantity,
        whatsapp,
        note,
      })
      .then((res) => {
        setData(res);
        setEditing(false);
        toast.success(t("merchant.sent"));
      })
      .catch(() => setError(t("merchant.applyError")))
      .finally(() => setBusy(false));
  };

  const application = data?.application ?? null;
  const tier = data?.priceTier ?? app.customerTier;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("merchant.title")}</span>
      </nav>

      <div className="mt-2">
        <h1 className="text-2xl font-black tracking-tight md:text-3xl">{t("merchant.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("merchant.subtitle")}</p>
      </div>

      {loading ? (
        <div className="mt-10 flex justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
        </div>
      ) : !customer ? (
        <div className="mt-5 rounded-3xl border bg-card p-6 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-muted">
            <LogIn className="size-5 text-muted-foreground" aria-hidden />
          </span>
          <p className="mt-3 text-sm text-muted-foreground">{t("merchant.loginRequired")}</p>
          <Link
            to="/login"
            search={{ redirect: "/merchant" }}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-2xl bg-primary px-5 text-sm font-bold text-primary-foreground"
          >
            {t("merchant.signIn")}
          </Link>
        </div>
      ) : application && !editing ? (
        <div className="mt-5 grid gap-3">
          {application.status === "pending" && (
            <div className="rounded-3xl border bg-card p-5">
              <span className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
                <Clock className="size-5" aria-hidden />
              </span>
              <h2 className="mt-3 text-lg font-black">{t("merchant.pendingTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("merchant.pendingBody")}</p>
              <dl className="mt-4 grid gap-2 rounded-2xl bg-surface-muted p-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">{t("merchant.storeName")}</dt>
                  <dd className="font-bold">{application.storeName}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("merchant.businessType")}</dt>
                  <dd className="font-bold">{application.businessType}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("merchant.city")}</dt>
                  <dd className="font-bold">{application.city}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("merchant.expectedQuantity")}</dt>
                  <dd className="font-bold">{application.expectedQuantity}</dd>
                </div>
              </dl>
            </div>
          )}

          {application.status === "approved" && (
            <div className="rounded-3xl border bg-card p-5">
              <span className="grid size-12 place-items-center rounded-2xl bg-success-soft text-success">
                <CheckCircle2 className="size-5" aria-hidden />
              </span>
              <h2 className="mt-3 text-lg font-black">{t("merchant.approvedTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("merchant.approvedBody", { tier: tierLabel(t, tier) })}
              </p>
            </div>
          )}

          {application.status === "rejected" && (
            <div className="rounded-3xl border bg-card p-5">
              <span className="grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger">
                <XCircle className="size-5" aria-hidden />
              </span>
              <h2 className="mt-3 text-lg font-black">{t("merchant.rejectedTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("merchant.rejectedBody")}</p>
              {application.rejectionReason && (
                <p className="mt-2 rounded-xl bg-danger-soft p-3 text-xs font-bold text-danger">
                  {t("merchant.rejectedReason", { reason: application.rejectionReason })}
                </p>
              )}
              <Button
                type="button"
                className="mt-4 h-11 rounded-xl font-extrabold"
                onClick={() => {
                  setEditing(true);
                  setError(null);
                }}
              >
                {t("merchant.reapply")}
              </Button>
            </div>
          )}

          <Link
            to="/"
            className="inline-flex min-h-11 w-fit items-center rounded-2xl border bg-surface px-4 text-sm font-bold"
          >
            {t("merchant.backHome")}
          </Link>
        </div>
      ) : (
        <form
          className="mt-5 grid gap-4 rounded-3xl border bg-card p-4 sm:p-5"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="flex items-start gap-2">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-muted">
              <Store className="size-5 text-muted-foreground" aria-hidden />
            </span>
            <div>
              <h2 className="font-black">{t("merchant.formTitle")}</h2>
              <p className="text-xs text-muted-foreground">
                {t("merchant.formHint")} — {customer.name} · <span className="ltr-iso">{customer.phone}</span>
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("merchant.storeName")} htmlFor="merchant-store" required>
              <Input
                id="merchant-store"
                value={storeName}
                onChange={(event) => setStoreName(event.target.value)}
                className="h-11"
                autoComplete="organization"
              />
            </Field>
            <Field label={t("merchant.businessType")} htmlFor="merchant-type" required>
              <Input
                id="merchant-type"
                value={businessType}
                onChange={(event) => setBusinessType(event.target.value)}
                className="h-11"
                placeholder="بقالة، ملابس، تجارة إلكترونية…"
              />
            </Field>
            <Field label={t("merchant.city")} htmlFor="merchant-city" required>
              <Input
                id="merchant-city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className="h-11"
              />
            </Field>
            <Field label={t("merchant.expectedQuantity")} htmlFor="merchant-qty" required>
              <Input
                id="merchant-qty"
                value={expectedQuantity}
                onChange={(event) => setExpectedQuantity(event.target.value)}
                className="h-11"
                placeholder="مثال: 50 قطعة شهرياً"
              />
            </Field>
            <Field label={t("merchant.whatsapp")} htmlFor="merchant-wa">
              <Input
                id="merchant-wa"
                value={whatsapp}
                onChange={(event) => setWhatsapp(event.target.value)}
                inputMode="tel"
                className="ltr-iso h-11"
              />
            </Field>
          </div>

          <Field label={t("merchant.note")} htmlFor="merchant-note">
            <Textarea
              id="merchant-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="min-h-24 rounded-xl"
              rows={3}
            />
          </Field>

          {error && (
            <p role="alert" className="text-xs font-bold text-danger">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy} className="h-11 rounded-xl px-5 font-extrabold">
              {busy ? t("merchant.submitting") : t("merchant.submit")}
            </Button>
            {editing && (
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-xl"
                onClick={() => setEditing(false)}
              >
                {t("common.cancel")}
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
