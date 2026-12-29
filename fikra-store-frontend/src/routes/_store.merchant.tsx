import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AuthField,
  authFormClass,
  authSubmitClass,
  authTitleClass,
} from "@/modules/storefront/auth/auth-form";
import { authInputClass } from "@/modules/storefront/auth/auth-fields";
import {
  ProgramBlockedCard,
  ProgramCard,
  ProgramGuestCard,
  ProgramLoading,
  ProgramPage,
  programPrimaryLinkClass,
} from "@/modules/storefront/program-page";
import { DeliveryAddressFields } from "@/modules/storefront/components/delivery-address-fields";
import { api, type MerchantApplicationState } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { loadCartContact, saveCartContact } from "@/shared/lib/cart-contact";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

export const Route = createFileRoute("/_store/merchant")({
  head: () => ({ meta: [{ title: "انضم كتاجر | متجر فكرة" }] }),
  component: MerchantPage,
});

function deliveryLine(city: string, address: string) {
  return `${city.trim()} — ${address.trim()}`;
}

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
  const [merchantCity, setMerchantCity] = useState("");
  const [merchantAddress, setMerchantAddress] = useState("");
  const [deliveryErrors, setDeliveryErrors] = useState<{
    city?: string;
    address?: string;
  }>({});
  const [note, setNote] = useState("");

  const savedDelivery = app.addresses[0];
  const hasSavedDelivery = Boolean(
    savedDelivery?.city?.trim() && savedDelivery?.address?.trim(),
  );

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
          setNote(application.note);
        } else {
          const saved = app.addresses[0];
          setMerchantCity(saved?.city ?? "");
          setMerchantAddress(saved?.address ?? "");
        }
      })
      .catch(() => {})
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

    let cityForApi: string;
    if (hasSavedDelivery && savedDelivery) {
      cityForApi = deliveryLine(savedDelivery.city, savedDelivery.address);
    } else {
      const city = merchantCity.trim();
      const address = merchantAddress.trim();
      const missing: { city?: string; address?: string } = {};
      if (!city) missing.city = t("checkout.requiredField");
      if (!address) missing.address = t("checkout.requiredField");
      if (missing.city || missing.address) {
        setDeliveryErrors(missing);
        return;
      }
      setDeliveryErrors({});
      cityForApi = deliveryLine(city, address);
      app.setDeliveryAddress({ city, address });
      const contact = loadCartContact();
      saveCartContact({ ...contact, city, address });
    }

    setBusy(true);
    setError(null);
    void api
      .applyMerchant({
        phone: customer.phone,
        fullName: customer.name,
        storeName,
        businessType: "",
        city: cityForApi,
        expectedQuantity: "",
        whatsapp: customer.phone,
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
    <ProgramPage>
      {loading || !app.sessionChecked ? (
        <ProgramLoading />
      ) : app.marketerSignedIn ? (
        <ProgramBlockedCard
          title={t("merchant.marketerBlockedTitle")}
          body={t("merchant.marketerBlockedBody")}
          action={
            <Link to="/marketer" className={programPrimaryLinkClass}>
              {t("merchant.openMarketer")}
            </Link>
          }
        />
      ) : !customer ? (
        <ProgramGuestCard
          title={t("merchant.title")}
          body={t("merchant.loginRequired")}
          action={
            <Link to="/login" search={{ redirect: "/merchant" }} className={programPrimaryLinkClass}>
              {t("merchant.signIn")}
            </Link>
          }
        />
      ) : application && !editing ? (
        <ProgramCard title={t("merchant.title")}>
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
        </ProgramCard>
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
          {hasSavedDelivery && savedDelivery ? (
            <AuthField id="merchant-address" label={t("merchant.address")}>
              <Input
                id="merchant-address"
                value={deliveryLine(savedDelivery.city, savedDelivery.address)}
                readOnly
                className={authInputClass(false)}
                autoComplete="street-address"
              />
            </AuthField>
          ) : (
            <div className="grid gap-3">
              <DeliveryAddressFields
                idPrefix="merchant"
                city={merchantCity}
                address={merchantAddress}
                onCityChange={(city) => {
                  setMerchantCity(city);
                  if (deliveryErrors.city) {
                    setDeliveryErrors(({ city: _omit, ...rest }) => rest);
                  }
                }}
                onAddressChange={(address) => {
                  setMerchantAddress(address);
                  if (deliveryErrors.address) {
                    setDeliveryErrors(({ address: _omit, ...rest }) => rest);
                  }
                }}
                showShipping={false}
                errors={deliveryErrors}
              />
            </div>
          )}
          <AuthField id="merchant-wa" label={t("merchant.whatsapp")}>
            <Input
              id="merchant-wa"
              value={customer.phone}
              readOnly
              disabled
              inputMode="tel"
              className={authInputClass(false, "ltr-iso")}
              autoComplete="tel"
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
    </ProgramPage>
  );
}
