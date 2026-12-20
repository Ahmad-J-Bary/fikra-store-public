import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, Loader2, LogIn, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AuthField,
  authFormClass,
  authPageClass,
  authSubmitClass,
  authTitleClass,
} from "@/modules/storefront/auth/auth-form";
import { authInputClass } from "@/modules/storefront/auth/auth-fields";
import { api, type MerchantApplicationState } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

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
  const [address, setAddress] = useState("");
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
          setAddress(application.city);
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
    if (!storeName.trim()) {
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
        businessType: "",
        city: address,
        expectedQuantity: "",
        whatsapp,
        note,
      })
      .then((res) => {
        setData(res);
        setEditing(false);
        toast.success(t("merchant.sent"));
        void app.refreshProgramSession();
      })
      .catch(() => setError(t("merchant.applyError")))
      .finally(() => setBusy(false));
  };

  const application = data?.application ?? null;
  const tier = data?.priceTier ?? app.customerTier;

  return (
    <div className={authPageClass}>
      {loading || !app.sessionChecked ? (
        <div className="mt-10 flex justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
        </div>
      ) : app.marketerSignedIn ? (
        <div className={authFormClass}>
          <h1 className={authTitleClass}>{t("merchant.marketerBlockedTitle")}</h1>
          <p className="text-center text-sm text-muted-foreground">
            {t("merchant.marketerBlockedBody")}
          </p>
          <Link
            to="/marketer"
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 text-base font-extrabold text-primary-foreground"
          >
            {t("merchant.openMarketer")}
          </Link>
        </div>
      ) : !customer ? (
        <div className={authFormClass}>
          <h1 className={authTitleClass}>{t("merchant.title")}</h1>
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-muted">
            <LogIn className="size-5 text-muted-foreground" aria-hidden />
          </span>
          <p className="text-center text-sm text-muted-foreground">{t("merchant.loginRequired")}</p>
          <Link
            to="/login"
            search={{ redirect: "/merchant" }}
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary px-5 text-base font-extrabold text-primary-foreground"
          >
            {t("merchant.signIn")}
          </Link>
        </div>
      ) : application && !editing ? (
        <div className={authFormClass}>
          <h1 className={authTitleClass}>{t("merchant.title")}</h1>
          {application.status === "pending" && (
            <>
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
                <Clock className="size-5" aria-hidden />
              </span>
              <h2 className="text-center text-lg font-black">{t("merchant.pendingTitle")}</h2>
              <p className="text-center text-sm text-muted-foreground">
                {t("merchant.pendingBody")}
              </p>
              <dl className="grid gap-2 rounded-2xl bg-surface-muted p-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">{t("auth.fullName")}</dt>
                  <dd className="font-bold">{application.fullName || customer.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("merchant.storeName")}</dt>
                  <dd className="font-bold">{application.storeName}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t("merchant.address")}</dt>
                  <dd className="font-bold">{application.city || "—"}</dd>
                </div>
              </dl>
            </>
          )}

          {application.status === "approved" && (
            <>
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-success-soft text-success">
                <CheckCircle2 className="size-5" aria-hidden />
              </span>
              <h2 className="text-center text-lg font-black">{t("merchant.approvedTitle")}</h2>
              <p className="text-center text-sm text-muted-foreground">
                {t("merchant.approvedBody", { tier: tierLabel(t, tier) })}
              </p>
            </>
          )}

          {application.status === "rejected" && (
            <>
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger">
                <XCircle className="size-5" aria-hidden />
              </span>
              <h2 className="text-center text-lg font-black">{t("merchant.rejectedTitle")}</h2>
              <p className="text-center text-sm text-muted-foreground">
                {t("merchant.rejectedBody")}
              </p>
              {application.rejectionReason && (
                <p className="rounded-xl bg-danger-soft p-3 text-xs font-bold text-danger">
                  {t("merchant.rejectedReason", { reason: application.rejectionReason })}
                </p>
              )}
              <Button
                type="button"
                className={authSubmitClass}
                onClick={() => {
                  setEditing(true);
                  setError(null);
                }}
              >
                {t("merchant.reapply")}
              </Button>
            </>
          )}

          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center rounded-2xl border bg-surface px-4 text-sm font-bold"
          >
            {t("merchant.backHome")}
          </Link>
        </div>
      ) : (
        <form
          className={authFormClass}
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <h1 className={authTitleClass}>{t("merchant.title")}</h1>

          <AuthField id="merchant-name" label={t("auth.fullName")}>
            <Input
              id="merchant-name"
              value={customer.name}
              readOnly
              className={authInputClass(false)}
              autoComplete="name"
            />
          </AuthField>
          <AuthField id="merchant-store" label={t("merchant.storeName")} required>
            <Input
              id="merchant-store"
              value={storeName}
              onChange={(event) => setStoreName(event.target.value)}
              className={authInputClass(false)}
              autoComplete="organization"
              placeholder={t("merchant.storePlaceholder")}
            />
          </AuthField>
          <AuthField id="merchant-address" label={t("merchant.address")}>
            <Input
              id="merchant-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className={authInputClass(false)}
              autoComplete="street-address"
              placeholder={t("merchant.addressPlaceholder")}
            />
          </AuthField>
          <AuthField id="merchant-wa" label={t("merchant.whatsapp")}>
            <Input
              id="merchant-wa"
              value={whatsapp}
              onChange={(event) => setWhatsapp(event.target.value)}
              inputMode="tel"
              className={authInputClass(false, "ltr-iso")}
            />
          </AuthField>
          <AuthField id="merchant-note" label={t("merchant.note")}>
            <Textarea
              id="merchant-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="min-h-24 rounded-xl"
              rows={3}
              placeholder={t("merchant.notePlaceholder")}
            />
          </AuthField>

          {error && (
            <p role="alert" className="text-center text-xs font-bold text-danger">
              {error}
            </p>
          )}

          <div className="flex flex-col items-center gap-2">
            <Button type="submit" disabled={busy} className={`${authSubmitClass} min-w-52 px-8`}>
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
