import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, LogOut, MapPin, Package, Plus, Search, User } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { phoneDigits } from "@/shared/lib/phone";
import { orderGrandUsd } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { ConfirmDialog, EmptyState, Field, StatusBadge } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

type Tab = "profile" | "addresses" | "orders";

export const Route = createFileRoute("/_store/account")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => {
    const tab = search["tab"];
    return tab === "addresses" || tab === "orders" ? { tab } : {};
  },
  head: () => ({ meta: [{ title: "حسابي | متجر فكرة" }] }),
  component: AccountPage,
});

const tabs: { key: Tab; labelKey: string; Icon: typeof User }[] = [
  { key: "profile", labelKey: "account.profile", Icon: User },
  { key: "addresses", labelKey: "account.addresses", Icon: MapPin },
  { key: "orders", labelKey: "account.orders", Icon: Package },
];

function AddressDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: { id?: string; label: string; city: string; address: string };
}) {
  const app = useApp();
  const { t } = app;
  const [label, setLabel] = useState(initial?.label ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {initial?.id ? t("account.editAddress") : t("account.addAddress")}
          </DialogTitle>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!city.trim() || !address.trim()) {
              setError(t("checkout.requiredField"));
              return;
            }
            if (initial?.id) {
              app.updateAddress({
                id: initial.id,
                label: label.trim() || t("account.addresses"),
                city,
                address,
              });
            } else {
              app.addAddress({ label: label.trim() || t("account.addresses"), city, address });
            }
            toast.success(t("common.done"));
            onOpenChange(false);
          }}
        >
          <Field label={t("account.addresses")} htmlFor="addr-label">
            <Input
              id="addr-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              className="h-11"
              placeholder="المنزل"
            />
          </Field>
          <Field label={t("checkout.city")} htmlFor="addr-city" required error={error ?? undefined}>
            <Input
              id="addr-city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              className="h-11"
            />
          </Field>
          <Field label={t("checkout.address")} htmlFor="addr-line" required>
            <Input
              id="addr-line"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="h-11"
            />
          </Field>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit">{t("common.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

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

  if (app.role !== "customer" || !app.customer) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState
          icon={<User className="size-6" />}
          title={t("auth.guestTitle")}
          body={t("auth.guestBody")}
          action={
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground"
            >
              {t("common.signIn")}
            </Link>
          }
        />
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
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border bg-card p-1.5 md:grid-cols-1">
            {tabs.map(({ key, labelKey, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={tab === key}
                className={cn(
                  "flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold md:justify-start md:px-3 md:text-sm",
                  tab === key
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{t(labelKey)}</span>
              </button>
            ))}
          </div>
        </aside>

        <div className="min-w-0">
          {tab === "profile" && (
            <section className="grid gap-3 rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("account.profile")}</h2>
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
            </section>
          )}

          {tab === "addresses" && (
            <section className="grid gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-black">{t("account.addresses")}</h2>
                <Button
                  onClick={() => setEditing({ label: "", city: "", address: "" })}
                  className="h-10 rounded-xl"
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
                    <li key={item.id} className="rounded-2xl border bg-card p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-sm font-bold">
                            {item.label}
                            {index === 0 && (
                              <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-bold text-success">
                                {t("account.defaultAddress")}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">{item.city}</p>
                          <p className="text-xs text-muted-foreground">{item.address}</p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {index !== 0 && (
                            <button
                              type="button"
                              onClick={() => app.setDefaultAddress(item.id)}
                              className="min-h-9 rounded-lg border px-2.5 text-[11px] font-bold hover:bg-muted"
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
                            className="min-h-9 rounded-lg border px-2.5 text-[11px] font-bold hover:bg-muted"
                          >
                            {t("common.edit")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(item.id)}
                            className="min-h-9 rounded-lg border border-danger/30 px-2.5 text-[11px] font-bold text-danger hover:bg-danger-soft"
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-black">{t("account.orders")}</h2>
                <label className="relative block">
                  <span className="sr-only">{t("account.searchOrders")}</span>
                  <Search
                    className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    value={orderQuery}
                    onChange={(event) => setOrderQuery(event.target.value)}
                    placeholder={t("account.searchOrders")}
                    className="h-11 w-56 ps-9"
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
                        className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3 transition hover:shadow-card"
                      >
                        <span className="ltr-iso text-sm font-black">{order.no}</span>
                        <StatusBadge status={order.status} />
                        <span className="text-xs text-muted-foreground">
                          {app.date(order.createdAt)}
                        </span>
                        <span className="ltr-iso ms-auto text-sm font-extrabold">
                          {app.money(orderGrandUsd(order))}
                        </span>
                        <ChevronLeft className="size-4 text-muted-foreground" aria-hidden />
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
