import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { MerchantApplication } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { phoneDigits } from "@/shared/lib/phone";
import { formatOrderMoney, waLink } from "@/shared/lib/format";
import { orderGrandUsd, type PriceTier } from "@/shared/lib/mock";
import { AdminShell } from "@/modules/admin/AdminShell";
import { ConfirmDialog, EmptyState, StatusBadge } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

export const Route = createFileRoute("/admin/customers/$id")({
  head: () => ({ meta: [{ title: "ملف العميل | إدارة المتجر" }] }),
  component: CustomerDetail,
});

function CustomerDetail() {
  const { id } = Route.useParams();
  const app = useApp();
  const { t } = app;
  const customer = app.customers.find((item) => item.id === id);
  const [rejectTarget, setRejectTarget] = useState<MerchantApplication | null>(null);

  if (!customer) {
    return (
      <AdminShell title={t("customers.detail")} description={t("customers.emptyBody")}>
        <EmptyState title={t("customers.empty")} body={t("customers.emptyBody")} />
      </AdminShell>
    );
  }

  const customerDigits = phoneDigits(customer.phone);
  const orders = app.orders.filter((order) => phoneDigits(order.customerPhone) === customerDigits);
  const tier = app.priceTiers[customerDigits] ?? "retail";
  const application = app.merchantApplications.find(
    (item) => phoneDigits(item.phone) === customerDigits,
  );

  return (
    <AdminShell
      title={customer.name}
      description={t("customers.detail")}
      fill
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <ChevronLeft className="size-3" aria-hidden />
          <Link to="/admin/customers" className="hover:text-foreground">
            {t("customers.title")}
          </Link>
          <ChevronLeft className="size-3" aria-hidden />
          <span className="font-bold text-foreground">{customer.name}</span>
        </nav>
      }
    >
      <div className="grid gap-3 overflow-y-auto pe-1 lg:min-h-0 lg:flex-1 lg:grid-cols-[300px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <section className="rounded-3xl border bg-card p-4 lg:min-h-0 lg:overflow-y-auto">
          <p className="ltr-iso text-sm font-bold">{customer.phone}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("customers.title")}: {app.date(customer.createdAt)}
          </p>
          <div className="mt-3 grid gap-1">
            <label className="grid gap-1 text-xs font-bold">
              {t("customers.tier")}
              <Select
                value={tier}
                onValueChange={(value) => {
                  void app
                    .setCustomerTier(customer.phone, value as PriceTier)
                    .then(() => toast.success(t("common.done")))
                    .catch(() => toast.error(t("common.error")));
                }}
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="retail">{t("customers.tierRetail")}</SelectItem>
                  <SelectItem value="half">{t("customers.tierHalf")}</SelectItem>
                  <SelectItem value="wholesale">{t("customers.tierWholesale")}</SelectItem>
                </SelectContent>
              </Select>
            </label>
            <p className="text-[11px] text-muted-foreground">{t("customers.tierHint")}</p>
          </div>
          {application && (
            <div className="mt-3 rounded-2xl border bg-surface-muted p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black">{t("customers.applicationTitle")}</p>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    application.status === "approved"
                      ? "bg-success-soft text-success"
                      : application.status === "rejected"
                        ? "bg-danger-soft text-danger"
                        : "bg-accent text-accent-foreground"
                  }`}
                >
                  {application.status === "approved"
                    ? t("customers.applicationApproved")
                    : application.status === "rejected"
                      ? t("customers.applicationRejected")
                      : t("customers.applicationPending")}
                </span>
              </div>
              <dl className="mt-2 grid gap-1.5 text-xs">
                <div>
                  <dt className="text-muted-foreground">{t("customers.storeName")}</dt>
                  <dd className="font-bold">{application.storeName}</dd>
                </div>
                {application.businessType ? (
                  <div>
                    <dt className="text-muted-foreground">{t("customers.businessType")}</dt>
                    <dd className="font-bold">{application.businessType}</dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-muted-foreground">{t("merchant.address")}</dt>
                  <dd className="font-bold">{application.city || "—"}</dd>
                </div>
                {application.expectedQuantity ? (
                  <div>
                    <dt className="text-muted-foreground">{t("customers.expectedQuantity")}</dt>
                    <dd className="font-bold">{application.expectedQuantity}</dd>
                  </div>
                ) : null}
                {application.note && (
                  <div>
                    <dt className="text-muted-foreground">{t("customers.appNote")}</dt>
                    <dd className="font-bold">{application.note}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted-foreground">{t("customers.applicationDate")}</dt>
                  <dd className="font-bold">{app.date(application.updatedAt)}</dd>
                </div>
              </dl>
              {application.status === "pending" && (
                <>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    {t("customers.approveHint")}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-2 h-10 w-full text-xs font-bold text-danger"
                    onClick={() => setRejectTarget(application)}
                  >
                    {t("customers.rejectApplication")}
                  </Button>
                </>
              )}
              {application.status === "rejected" && application.rejectionReason && (
                <p className="mt-2 rounded-xl bg-danger-soft p-2.5 text-[11px] font-bold text-danger">
                  {application.rejectionReason}
                </p>
              )}
            </div>
          )}
          <div className="mt-3 grid gap-2">
            <a
              href={waLink(`${t("customers.detail")} — ${customer.name}`)}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-success px-3 text-sm font-bold text-on-success"
            >
              <MessageCircle className="size-4" aria-hidden />
              {t("customers.contactWhatsapp")}
            </a>
            <a
              href={`tel:${customer.phone.replace(/\s/g, "")}`}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border bg-surface px-3 text-sm font-bold"
            >
              <Phone className="size-4" aria-hidden />
              {t("customers.contactCall")}
            </a>
          </div>
          {customer.addresses.length > 0 && (
            <ul className="mt-3 grid gap-1.5 text-xs text-muted-foreground">
              {customer.addresses.map((address) => (
                <li key={address.id} className="rounded-xl bg-surface-muted p-2">
                  <span className="block font-bold text-foreground">{address.label}</span>
                  {address.city} — {address.address}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border bg-card p-4 lg:min-h-0 lg:overflow-y-auto">
          <h2 className="font-black">{t("customers.ordersHistory")}</h2>
          {orders.length === 0 ? (
            <p className="mt-2 rounded-xl bg-surface-muted p-3 text-xs text-muted-foreground">
              {t("customers.noOrders")}
            </p>
          ) : (
            <ul className="mt-2 grid gap-2">
              {orders.map((order) => (
                <li key={order.no}>
                  <Link
                    to="/admin/orders/$orderNo"
                    params={{ orderNo: order.no }}
                    className="flex flex-wrap items-center gap-2 rounded-xl border p-2.5 text-sm hover:bg-muted"
                  >
                    <span className="ltr-iso font-black">{order.no}</span>
                    <StatusBadge status={order.status} />
                    <span className="text-xs text-muted-foreground">
                      {app.date(order.createdAt)}
                    </span>
                    <span className="ltr-iso ms-auto font-bold">
                      {formatOrderMoney(
                        orderGrandUsd(order),
                        order.paymentCurrency,
                        order.paymentRate,
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <ConfirmDialog
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
        title={t("customers.rejectTitle")}
        body={t("customers.rejectConfirm", {
          name: rejectTarget ? rejectTarget.fullName || rejectTarget.phone : "",
        })}
        confirmLabel={t("customers.rejectApplication")}
        destructive
        onConfirm={() => {
          if (!rejectTarget) return;
          const target = rejectTarget;
          setRejectTarget(null);
          void app
            .rejectMerchantApplication(target.id, "")
            .then(() => toast.success(t("customers.rejectDone")))
            .catch(() => toast.error(t("common.error")));
        }}
      />
    </AdminShell>
  );
}
