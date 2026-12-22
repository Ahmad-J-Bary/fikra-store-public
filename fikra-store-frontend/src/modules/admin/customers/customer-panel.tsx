import { ChevronDown, MessageCircle, UserRound } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { RecordPanelShell } from "@/modules/admin/record-panel-shell";
import { useApp } from "@/shared/lib/app-state";
import { formatOrderMoney, waLink } from "@/shared/lib/format";
import { phoneDigits } from "@/shared/lib/phone";
import { orderGrandUsd, type Customer, type PriceTier } from "@/shared/lib/mock";
import { ConfirmDialog, StatusBadge } from "@/shared/kit";
import { cn } from "@/shared/lib/utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

function tierConfirmKey(tier: PriceTier) {
  if (tier === "wholesale") return "customers.tierConfirmWholesale";
  if (tier === "half") return "customers.tierConfirmHalf";
  return "customers.tierConfirmRetail";
}

export function CustomerPanel({
  customer,
  onClose,
}: {
  customer: Customer;
  onClose: () => void;
}) {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const customerDigits = phoneDigits(customer.phone);
  const orders = app.orders.filter((order) => phoneDigits(order.customerPhone) === customerDigits);
  const tier = app.priceTiers[customerDigits] ?? "retail";
  const application = [...app.merchantApplications]
    .filter((item) => phoneDigits(item.phone) === customerDigits)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const [pendingTier, setPendingTier] = useState<PriceTier | null>(null);
  const [ordersOpen, setOrdersOpen] = useState(true);

  const applyTier = () => {
    if (!pendingTier) return;
    const next = pendingTier;
    setPendingTier(null);
    void app
      .setCustomerTier(customer.phone, next)
      .then(() => toast.success(t("common.done")))
      .catch(() => toast.error(t("common.error")));
  };

  return (
    <RecordPanelShell
      label={t("customers.panelTitle")}
      icon={<UserRound className="size-3.5" aria-hidden />}
      title={customer.name}
      closeLabel={t("dock.close")}
      onClose={onClose}
    >
      <div className="grid gap-3">
        <div className="flex items-center gap-3">
          <label htmlFor="customer-panel-tier" className="shrink-0 text-sm font-black">
            {t("customers.tierSelect")}
          </label>
          <div className="min-w-0 flex-1">
            <Select
              value={tier}
              onValueChange={(value) => {
                const next = value as PriceTier;
                if (next === tier) return;
                setPendingTier(next);
              }}
            >
              <SelectTrigger id="customer-panel-tier" className="h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="retail">{t("customers.tierRetail")}</SelectItem>
                <SelectItem value="half">{t("customers.tierHalf")}</SelectItem>
                <SelectItem value="wholesale">{t("customers.tierWholesale")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {application ? (
          <section className="grid gap-2 rounded-2xl border bg-surface-muted p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-black">{t("customers.applicationTitle")}</h2>
              <span
                className={
                  application.status === "approved"
                    ? "rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-bold text-success"
                    : application.status === "rejected"
                      ? "rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-bold text-danger"
                      : "rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground"
                }
              >
                {application.status === "approved"
                  ? t("customers.applicationApproved")
                  : application.status === "rejected"
                    ? t("customers.applicationRejected")
                    : t("customers.applicationPending")}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{app.date(application.updatedAt)}</p>
            <dl className="grid gap-2 text-xs">
              <div>
                <dt className="text-muted-foreground">{t("customers.storeName")}</dt>
                <dd className="font-bold">{application.storeName || "—"}</dd>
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
              {application.whatsapp ? (
                <div>
                  <dt className="text-muted-foreground">{t("customers.contactWhatsapp")}</dt>
                  <dd className="ltr-iso font-bold">{application.whatsapp}</dd>
                </div>
              ) : null}
              {application.note ? (
                <div>
                  <dt className="text-muted-foreground">{t("customers.appNote")}</dt>
                  <dd className="font-bold">{application.note}</dd>
                </div>
              ) : null}
            </dl>
            {application.status === "rejected" && application.rejectionReason ? (
              <p className="rounded-xl bg-danger-soft p-2.5 text-xs font-bold text-danger">
                {application.rejectionReason}
              </p>
            ) : null}
          </section>
        ) : null}

        <a
          href={waLink(`${t("customers.detail")} — ${customer.name}`, customer.phone)}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-success px-3 text-sm font-bold text-on-success"
        >
          <MessageCircle className="size-4" aria-hidden />
          {t("customers.contactWhatsapp")}
        </a>

        {customer.addresses.length > 0 ? (
          <ul className="grid gap-1.5 text-xs text-muted-foreground">
            {customer.addresses.map((address) => (
              <li key={address.id} className="rounded-xl bg-surface-muted p-2">
                <span className="block font-bold text-foreground">{address.label}</span>
                {address.city} — {address.address}
              </li>
            ))}
          </ul>
        ) : null}

        <Collapsible
          open={ordersOpen}
          onOpenChange={setOrdersOpen}
          className="overflow-hidden rounded-2xl border bg-card"
        >
          <CollapsibleTrigger
            className="flex min-h-12 w-full items-center justify-between gap-2 px-3 py-3 text-start"
            aria-label={t("customers.ordersHistory")}
          >
            <span className="text-sm font-black">{t("customers.ordersHistory")}</span>
            <ChevronDown
              className={cn("size-4 shrink-0 transition-transform", ordersOpen && "rotate-180")}
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="border-t px-3 pb-3 pt-2">
            {orders.length === 0 ? (
              <p className="rounded-xl bg-surface-muted p-3 text-xs text-muted-foreground">
                {t("customers.noOrders")}
              </p>
            ) : (
              <ul className="grid gap-2">
                {orders.map((order) => (
                  <li key={order.no}>
                    <button
                      type="button"
                      onClick={() =>
                        void navigate({ to: "/admin/orders", search: { order: order.no } })
                      }
                      className="flex w-full flex-wrap items-center gap-2 rounded-xl border p-2.5 text-start text-sm hover:bg-muted"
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
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CollapsibleContent>
        </Collapsible>
      </div>

      <ConfirmDialog
        open={pendingTier !== null}
        onOpenChange={(open) => {
          if (!open) setPendingTier(null);
        }}
        title={t("customers.tierConfirmTitle")}
        body={pendingTier ? t(tierConfirmKey(pendingTier)) : ""}
        confirmLabel={t("common.confirm")}
        onConfirm={applyTier}
      />
    </RecordPanelShell>
  );
}
