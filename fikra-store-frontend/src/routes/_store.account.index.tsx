import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, Handshake, LogOut, MapPin, Package, Search, Store, User } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { AccountDeliveryAddress } from "@/modules/storefront/account/account-delivery-address";
import { isValidIntlPhone, phoneDigits, sanitizeIntlPhoneInput } from "@/shared/lib/phone";
import { phoneMessage } from "@/modules/storefront/auth/auth-fields";
import { orderGrandUsd } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { EmptyState, Field, Money, Skeleton, StatusBadge } from "@/shared/kit";
import { api } from "@/shared/lib/api";
import { currencySymbol, type Currency } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { AccountMarketerTab } from "@/modules/storefront/account/account-marketer-tab";
import { hasStoreAccount } from "@/shared/lib/store-session";
import type { PriceTier } from "@/shared/lib/mock";

function isMerchantTier(tier: PriceTier) {
  return tier === "half" || tier === "wholesale";
}

type Tab = "profile" | "marketer" | "addresses" | "orders";

export const Route = createFileRoute("/_store/account/")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => {
    const tab = search["tab"];
    return tab === "addresses" || tab === "orders" || tab === "profile" || tab === "marketer"
      ? { tab }
      : {};
  },
  head: () => ({ meta: [{ title: "حسابي | متجر فكرة" }] }),
  component: AccountPage,
});

const staticTabs: { key: Exclude<Tab, "marketer">; labelKey: string; Icon: typeof User }[] = [
  { key: "profile", labelKey: "account.profile", Icon: User },
  { key: "addresses", labelKey: "account.addresses", Icon: MapPin },
  { key: "orders", labelKey: "account.orders", Icon: Package },
];

function ProfileTab({ merchant }: { merchant: boolean }) {
  const app = useApp();
  const { t } = app;
  const customer = app.customer!;
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone);
  const [storeName, setStoreName] = useState("");
  const [savedStoreName, setSavedStoreName] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);

  useEffect(() => {
    setName(customer.name);
    setPhone(customer.phone);
  }, [customer.name, customer.phone]);

  useEffect(() => {
    if (!merchant) {
      setStoreName("");
      setSavedStoreName("");
      return;
    }
    void api.merchantApplication().then((state) => {
      const next = state.application?.storeName?.trim() ?? "";
      setStoreName(next);
      setSavedStoreName(next);
    });
  }, [merchant, customer.phone]);

  const saveProfile = (patch: { fullName?: string; phone?: string }) => {
    void api
      .saveCustomerProfile(patch)
      .then((user) => {
        app.applyCustomerProfile(user);
        toast.success(t("common.done"));
      })
      .catch(() => toast.error(t("common.error")));
  };

  const saveStoreName = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      toast.error(t("merchant.required"));
      setStoreName(savedStoreName);
      return;
    }
    if (trimmed === savedStoreName) return;
    void api
      .saveMerchantStoreName(trimmed)
      .then((state) => {
        const next = state.application?.storeName?.trim() ?? trimmed;
        setStoreName(next);
        setSavedStoreName(next);
        toast.success(t("common.done"));
      })
      .catch(() => {
        setStoreName(savedStoreName);
        toast.error(t("common.error"));
      });
  };

  return (
    <section className="rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-3">
        {merchant ? (
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink text-ink-foreground"
            aria-hidden
          >
            <Store className="size-4" strokeWidth={1.75} />
          </span>
        ) : null}
        <h2 className="text-lg font-extrabold">{t("account.profile")}</h2>
      </div>
      <div className="mt-4 grid gap-3">
        {merchant ? (
          <Field label={t("merchant.storeName")} htmlFor="profile-store" inline>
            <Input
              id="profile-store"
              value={storeName}
              onChange={(event) => setStoreName(event.target.value)}
              onBlur={() => saveStoreName(storeName)}
              placeholder={t("merchant.storePlaceholder")}
              className="h-11 min-w-0 flex-1 basis-0"
              autoComplete="organization"
            />
          </Field>
        ) : null}
        <Field label={t("cart.yourName")} htmlFor="profile-name" inline>
          <Input
            id="profile-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => {
              const trimmed = name.trim();
              if (!trimmed || trimmed === customer.name) return;
              saveProfile({ fullName: trimmed });
            }}
            className="h-11 min-w-0 flex-1 basis-0"
            autoComplete="name"
          />
        </Field>
        <Field
          label={t("cart.yourPhone")}
          htmlFor="profile-phone"
          inline
          error={phoneError ?? undefined}
        >
          <Input
            id="profile-phone"
            value={phone}
            onChange={(event) => {
              const value = sanitizeIntlPhoneInput(event.target.value);
              setPhone(value);
              if (phoneError) setPhoneError(phoneMessage(value, t));
            }}
            onBlur={() => {
              const trimmed = phone.replace(/[\s-]/g, "");
              const invalid = phoneMessage(phone, t);
              if (invalid) {
                setPhoneError(invalid);
                return;
              }
              setPhoneError(null);
              if (!trimmed || trimmed === customer.phone.replace(/[\s-]/g, "")) return;
              if (!isValidIntlPhone(trimmed)) return;
              saveProfile({ phone: trimmed });
            }}
            inputMode="tel"
            className="ltr-iso h-11 min-w-0 flex-1 basis-0"
            autoComplete="tel"
            placeholder={t("cart.phonePlaceholder")}
          />
        </Field>
        <Field label={t("cart.chooseCurrency")} htmlFor="profile-currency" inline>
          <Select
            value={app.currency}
            onValueChange={(currency) => {
              const next = currency as Currency;
              if (app.currency === next) return;
              void api
                .saveCustomerProfile({ displayCurrency: next })
                .then((user) => {
                  app.applyCustomerProfile(user);
                  app.setCurrency(next);
                  toast.success(t("common.done"));
                })
                .catch(() => toast.error(t("editor.uploadFailed")));
            }}
          >
            <SelectTrigger id="profile-currency" className="h-11 min-w-0 flex-1 basis-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["USD", "SYP"] as const).map((currency) => (
                <SelectItem key={currency} value={currency}>
                  {currencySymbol(currency)} {currency}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
    </section>
  );
}

function AccountPage() {
  const { tab = "profile" } = Route.useSearch();
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const [orderQuery, setOrderQuery] = useState("");
  const signedIn = hasStoreAccount(app);

  useEffect(() => {
    if (!app.hydrated) return;
    if (!signedIn) void navigate({ to: "/login", search: { redirect: "/account" } });
  }, [app.hydrated, signedIn, navigate]);

  useEffect(() => {
    if (!app.hydrated || !signedIn) return;
    if (tab === "marketer" && !app.marketerSignedIn)
      void navigate({ to: "/account", search: { tab: "profile" } });
  }, [app.hydrated, app.marketerSignedIn, signedIn, tab, navigate]);

  const tabs: { key: Tab; labelKey: string; Icon: typeof User }[] = app.marketerSignedIn
    ? [
        staticTabs[0]!,
        { key: "marketer", labelKey: "account.marketerTab", Icon: Handshake },
        ...staticTabs.slice(1),
      ]
    : [...staticTabs];

  if (!app.hydrated || !signedIn || !app.customer) {
    return (
      <div className="mx-auto max-w-6xl px-4 pt-5">
        <Skeleton className="h-8 w-40" />
        <div className="mt-4 grid gap-3">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    );
  }

  const myOrders = app.orders.filter(
    (order) => phoneDigits(order.customerPhone) === phoneDigits(app.customer?.phone ?? ""),
  );
  const filteredOrders = orderQuery
    ? myOrders.filter(
        (order) =>
          order.no.toLowerCase().includes(orderQuery.toLowerCase()) ||
          order.lines.some((line) => line.name.ar.includes(orderQuery)),
      )
    : myOrders;

  const setTab = (next: Tab) => void navigate({ to: "/account", search: { tab: next } });
  const merchantTier = isMerchantTier(app.customerTier);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight md:text-3xl">{t("account.title")}</h1>
        <button
          type="button"
          onClick={() => {
            app.signOut();
            toast.success(t("common.signOut"));
            void navigate({ to: "/" });
          }}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold text-danger hover:bg-muted"
        >
          <LogOut className="size-4" aria-hidden />
          {t("common.signOut")}
        </button>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="md:sticky md:top-24 md:self-start">
          <div
            role="tablist"
            aria-label={t("account.title")}
            className="grid grid-cols-1 gap-2 md:grid-cols-1 md:gap-1.5 md:rounded-2xl md:border md:bg-card md:p-1.5"
          >
            {tabs.map(({ key, labelKey, Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                onClick={() => setTab(key)}
                aria-selected={tab === key}
                aria-current={tab === key ? "page" : undefined}
                className={cn(
                  "flex min-h-12 w-full items-center gap-3 rounded-2xl border bg-card px-4 text-start text-sm font-bold md:min-h-11 md:rounded-xl md:border-0 md:px-3",
                  tab === key
                    ? "border-primary bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-xl md:size-8",
                    tab === key ? "bg-primary-foreground/15" : "bg-secondary",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="whitespace-nowrap">{t(labelKey)}</span>
              </button>
            ))}
          </div>
        </aside>

        <div className="min-w-0">
          {tab === "profile" && <ProfileTab merchant={merchantTier} />}

          {tab === "marketer" && app.marketerSignedIn && <AccountMarketerTab />}

          {tab === "addresses" && <AccountDeliveryAddress />}

          {tab === "orders" && (
            <section className="grid gap-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-black">{t("account.orders")}</h2>
                <label className="relative block w-full sm:w-56">
                  <span className="sr-only">{t("account.searchOrders")}</span>
                  <Search
                    className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    value={orderQuery}
                    onChange={(event) => setOrderQuery(event.target.value)}
                    placeholder={t("account.searchOrders")}
                    className="h-11 w-full ps-9"
                  />
                </label>
              </div>

              {!app.customerOrdersReady && myOrders.length === 0 ? (
                <div className="grid gap-2">
                  <Skeleton className="h-20 rounded-2xl" />
                  <Skeleton className="h-20 rounded-2xl" />
                </div>
              ) : myOrders.length === 0 ? (
                <EmptyState
                  icon={<Package className="size-6" />}
                  title={t("account.noOrders")}
                  body={t("account.noOrdersBody")}
                  action={
                    <Link
                      to="/shop"
                      className="min-h-11 rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
                    >
                      {t("store.shopAll")}
                    </Link>
                  }
                />
              ) : filteredOrders.length === 0 ? (
                <EmptyState title={t("adminOrders.filteredEmpty")} body={t("shop.emptyBody")} />
              ) : (
                <ul className="grid gap-2">
                  {filteredOrders.map((order) => (
                    <li key={order.no}>
                      <Link
                        to="/account/orders/$orderNo"
                        params={{ orderNo: order.no }}
                        className="grid gap-2 rounded-2xl border bg-card p-4 transition hover:shadow-card sm:flex sm:flex-wrap sm:items-center sm:gap-3"
                      >
                        <span className="flex items-center justify-between gap-3 sm:contents">
                          <span className="ltr-iso text-sm font-black">{order.no}</span>
                          <ChevronLeft
                            className="size-4 shrink-0 text-muted-foreground sm:order-last"
                            aria-hidden
                          />
                        </span>
                        <span className="flex items-center justify-between gap-3 sm:contents">
                          <StatusBadge status={order.status} className="w-fit" />
                          <span className="text-xs text-muted-foreground">
                            {app.date(order.createdAt)}
                          </span>
                        </span>
                        <span className="text-sm font-extrabold sm:ms-auto">
                          <Money
                            usd={orderGrandUsd(order)}
                            currency={order.paymentCurrency}
                            rate={order.paymentRate}
                          />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
