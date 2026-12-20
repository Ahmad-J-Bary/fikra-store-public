import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, LogOut, MapPin, Package, Plus, Search, User } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { AddressDialog } from "@/modules/storefront/account/address-dialog";
import { phoneDigits } from "@/shared/lib/phone";
import { orderGrandUsd } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { ConfirmDialog, EmptyState, Field, Money, Skeleton, StatusBadge } from "@/shared/kit";
import { api } from "@/shared/lib/api";
import { currencySymbol, type Currency } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

type Tab = "profile" | "addresses" | "orders";

export const Route = createFileRoute("/_store/account/")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => {
    const tab = search["tab"];
    return tab === "addresses" || tab === "orders" || tab === "profile" ? { tab } : {};
  },
  head: () => ({ meta: [{ title: "حسابي | متجر فكرة" }] }),
  component: AccountPage,
});

const tabs: { key: Tab; labelKey: string; Icon: typeof User }[] = [
  { key: "profile", labelKey: "account.profile", Icon: User },
  { key: "addresses", labelKey: "account.addresses", Icon: MapPin },
  { key: "orders", labelKey: "account.orders", Icon: Package },
];

function AccountPage() {
  const { tab = "profile" } = Route.useSearch();
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const [editing, setEditing] = useState<{
    id?: string;
    label: string;
    city: string;
    address: string;
  } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [orderQuery, setOrderQuery] = useState("");
  const signedIn = app.role === "customer" && app.customer !== null;

  useEffect(() => {
    if (!app.hydrated) return;
    if (!signedIn) void navigate({ to: "/login" });
  }, [app.hydrated, signedIn, navigate]);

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

  return (
    <div className="mx-auto max-w-6xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("account.title")}</span>
      </nav>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight md:text-3xl">{t("account.title")}</h1>
          <p className="text-sm text-muted-foreground">{app.customer.name}</p>
        </div>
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
          {tab === "profile" && (
            <section className="grid gap-4 rounded-3xl border bg-card p-4 sm:p-5">
              <h2 className="text-base font-black">{t("account.profile")}</h2>
              <Field label={t("common.name")} htmlFor="profile-name">
                <Input id="profile-name" value={app.customer.name} readOnly className="h-11" />
              </Field>
              <Field label={t("account.verifiedPhone")} htmlFor="profile-phone">
                <Input
                  id="profile-phone"
                  value={app.customer.phone}
                  readOnly
                  disabled
                  className="ltr-iso h-11"
                />
              </Field>
              <Field label={t("account.displayCurrency")} htmlFor="profile-currency">
                <div id="profile-currency" className="flex gap-1.5">
                  {(["USD", "SYP"] as const).map((currency) => (
                    <button
                      key={currency}
                      type="button"
                      onClick={() => {
                        if (app.currency === currency) return;
                        void api
                          .saveCustomerProfile({ displayCurrency: currency })
                          .then(() => {
                            app.setCurrency(currency as Currency);
                            toast.success(t("common.done"));
                          })
                          .catch(() => {
                            toast.error(t("editor.uploadFailed"));
                          });
                      }}
                      className={cn(
                        "min-h-11 flex-1 rounded-xl border text-sm font-bold",
                        app.currency === currency
                          ? "bg-primary text-primary-foreground"
                          : "bg-surface text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {currencySymbol(currency)}
                    </button>
                  ))}
                </div>
              </Field>
            </section>
          )}

          {tab === "addresses" && (
            <section className="grid gap-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-black">{t("account.addresses")}</h2>
                <Button
                  onClick={() => setEditing({ label: "", city: "", address: "" })}
                  className="h-11 w-full rounded-xl sm:w-auto"
                >
                  <Plus className="size-4" aria-hidden />
                  {t("account.addAddress")}
                </Button>
              </div>

              {app.addresses.length === 0 ? (
                <EmptyState
                  icon={<MapPin className="size-6" />}
                  title={t("account.noAddresses")}
                  body={t("account.noAddressesBody")}
                />
              ) : (
                <ul className="grid gap-2">
                  {app.addresses.map((item, index) => (
                    <li key={item.id} className="rounded-2xl border bg-card p-4">
                      <div className="grid gap-3">
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                            {item.label}
                            {index === 0 && (
                              <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-bold text-success">
                                {t("account.defaultAddress")}
                              </span>
                            )}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">{item.city}</p>
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            {item.address}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {index !== 0 && (
                            <button
                              type="button"
                              onClick={() => app.setDefaultAddress(item.id)}
                              className="min-h-11 flex-1 rounded-xl border px-3 text-xs font-bold hover:bg-muted sm:flex-none"
                            >
                              {t("account.setDefault")}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({
                                id: item.id,
                                label: item.label,
                                city: item.city,
                                address: item.address,
                              })
                            }
                            className="min-h-11 flex-1 rounded-xl border px-3 text-xs font-bold hover:bg-muted sm:flex-none"
                          >
                            {t("common.edit")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(item.id)}
                            className="min-h-11 flex-1 rounded-xl border border-danger/30 px-3 text-xs font-bold text-danger hover:bg-danger-soft sm:flex-none"
                          >
                            {t("common.delete")}
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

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

              {myOrders.length === 0 ? (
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

      {editing && (
        <AddressDialog
          key={editing.id ?? "new"}
          open={Boolean(editing)}
          onOpenChange={(open) => !open && setEditing(null)}
          initial={editing}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("account.deleteAddress")}
        body={t("account.deleteAddressBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={() => {
          if (deleting) app.removeAddress(deleting);
          toast.success(t("common.done"));
        }}
      />
    </div>
  );
}
