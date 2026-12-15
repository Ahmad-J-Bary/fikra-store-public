import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, UserCheck, Users } from "lucide-react";
import { PRICE_TIERS, type PriceTier } from "@/lib/mock";
import { useState } from "react";
import { toast } from "sonner";
import type { MerchantApplication } from "@/lib/api";
import { useAdminPref } from "@/lib/admin-prefs";
import { useApp } from "@/lib/app-state";
import { phoneDigits } from "@/lib/phone";
import { waLink } from "@/lib/format";
import { AdminPage } from "@/components/admin/AdminPage";
import { AdminSearch } from "@/components/admin/AdminToolbar";
import { ConfirmDialog, EmptyState } from "@/components/kit";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/admin/customers/")({
  head: () => ({ meta: [{ title: "الزبائن | إدارة المتجر" }] }),
  component: CustomersPage,
});

function digits(value: string) {
  return value.replace(/\D/g, "");
}

function tierLabel(t: (key: string) => string, tier: PriceTier) {
  return tier === "wholesale"
    ? t("customers.tierWholesale")
    : tier === "half"
      ? t("customers.tierHalf")
      : t("customers.tierRetail");
}

function TierBadge({ tier }: { tier: PriceTier }) {
  const { t } = useApp();
  const tone =
    tier === "wholesale"
      ? "bg-success-soft text-success"
      : tier === "half"
        ? "bg-accent text-accent-foreground"
        : "bg-muted text-muted-foreground";
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>
      {tierLabel(t, tier)}
    </span>
  );
}

function AppStatusBadge({ status }: { status: MerchantApplication["status"] }) {
  const { t } = useApp();
  const tone =
    status === "approved"
      ? "bg-success-soft text-success"
      : status === "rejected"
        ? "bg-danger-soft text-danger"
        : "bg-accent text-accent-foreground";
  const label =
    status === "approved"
      ? t("customers.applicationApproved")
      : status === "rejected"
        ? t("customers.applicationRejected")
        : t("customers.applicationPending");
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>{label}</span>;
}

function CustomersPage() {
  const app = useApp();
  const { t } = app;
  const [q, setQ] = useState("");
  const [tier, setTier] = useAdminPref<PriceTier | "all">("customers.tier", "all");
  const [tab, setTab] = useAdminPref<"customers" | "applications">("customers.tab", "customers");
  const [rejectTarget, setRejectTarget] = useState<MerchantApplication | null>(null);

  const pendingApplications = app.merchantApplications.filter(
    (item) => item.status === "pending",
  ).length;

  const customers = app.customers
    .filter((customer) => {
      if (tier === "all") return true;
      return (app.priceTiers[phoneDigits(customer.phone)] ?? "retail") === tier;
    })
    .filter((customer) => {
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return customer.name.toLowerCase().includes(needle) || customer.phone.includes(needle);
    });

  const approve = async (application: MerchantApplication, nextTier: "half" | "wholesale") => {
    const match = app.customers.find(
      (customer) => digits(customer.phone) === digits(application.phone),
    );
    try {
      await app.setCustomerTier(match?.phone ?? application.phone, nextTier);
      toast.success(t("customers.approveDone"));
    } catch {
      toast.error(t("common.error"));
    }
  };

  return (
    <AdminPage
      title={t("customers.title")}
      actions={
        <div className="flex shrink-0 gap-1 rounded-xl bg-surface-muted p-1">
          <button
            type="button"
            onClick={() => setTab("customers")}
            aria-pressed={tab === "customers"}
            className={`min-h-9 rounded-lg px-3 text-sm font-bold transition ${
              tab === "customers"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {t("customers.tabCustomers")}
          </button>
          <button
            type="button"
            onClick={() => setTab("applications")}
            aria-pressed={tab === "applications"}
            className={`min-h-9 rounded-lg px-3 text-sm font-bold transition ${
              tab === "applications"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {t("customers.tabApplications")}
            {pendingApplications > 0 && (
              <span className="ltr-iso ms-1.5 rounded-full bg-danger px-1.5 text-[10px] font-black text-on-danger">
                {pendingApplications}
              </span>
            )}
          </button>
        </div>
      }
      toolbar={
        tab === "customers" ? (
          <>
            <AdminSearch value={q} onChange={setQ} placeholder={t("customers.search")} />
            <Select
              value={tier === "all" ? "" : tier}
              onValueChange={(value) => setTier((value || "all") as PriceTier | "all")}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface sm:w-48"
                aria-label={t("customers.tier")}
              >
                <SelectValue placeholder={t("customers.tier")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("customers.tierAll")}</SelectItem>
                {PRICE_TIERS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {tierLabel(t, value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        ) : undefined
      }
    >
      {tab === "applications" ? (
        app.merchantApplications.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              icon={<UserCheck className="size-6" />}
              title={t("customers.applicationsEmpty")}
              body={t("customers.applicationsEmptyBody")}
            />
          </div>
        ) : (
          <ul className="mt-3 grid min-h-0 flex-1 content-start gap-3 overflow-y-auto">
            {app.merchantApplications.map((application) => {
              const match = app.customers.find(
                (customer) => digits(customer.phone) === digits(application.phone),
              );
              const name = application.fullName || application.phone;
              return (
                <li key={application.id} className="rounded-2xl border bg-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-black">{name}</p>
                      <p className="ltr-iso text-xs text-muted-foreground">{application.phone}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <AppStatusBadge status={application.status} />
                      <span className="text-[11px] text-muted-foreground">
                        {app.date(application.updatedAt)}
                      </span>
                    </div>
                  </div>

                  <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-muted-foreground">{t("customers.storeName")}</dt>
                      <dd className="font-bold">{application.storeName}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t("customers.businessType")}</dt>
                      <dd className="font-bold">{application.businessType}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t("customers.city")}</dt>
                      <dd className="font-bold">{application.city}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t("customers.expectedQuantity")}</dt>
                      <dd className="font-bold">{application.expectedQuantity}</dd>
                    </div>
                  </dl>

                  {application.note && (
                    <p className="mt-2 rounded-xl bg-surface-muted p-2.5 text-xs">
                      <span className="font-bold text-muted-foreground">
                        {t("customers.appNote")}:
                      </span>{" "}
                      {application.note}
                    </p>
                  )}
                  {application.status === "rejected" && application.rejectionReason && (
                    <p className="mt-2 rounded-xl bg-danger-soft p-2.5 text-xs font-bold text-danger">
                      {application.rejectionReason}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {application.status === "pending" && (
                      <>
                        <Button
                          type="button"
                          className="min-h-10 rounded-xl px-4 text-xs font-bold"
                          onClick={() => approve(application, "half")}
                        >
                          {t("customers.approveHalf")}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-10 rounded-xl px-4 text-xs font-bold"
                          onClick={() => approve(application, "wholesale")}
                        >
                          {t("customers.approveWholesale")}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-10 rounded-xl px-4 text-xs font-bold text-danger"
                          onClick={() => setRejectTarget(application)}
                        >
                          {t("customers.rejectApplication")}
                        </Button>
                      </>
                    )}
                    <a
                      href={waLink(
                        `${t("customers.applicationTitle")} — ${name}`,
                        application.whatsapp || application.phone,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold hover:bg-muted"
                    >
                      <MessageCircle className="size-3.5" aria-hidden />
                      {t("customers.contactWhatsapp")}
                    </a>
                    {match && (
                      <Link
                        to="/admin/customers/$id"
                        params={{ id: match.id }}
                        className="inline-flex min-h-10 items-center rounded-xl border bg-surface px-3 text-xs font-bold hover:bg-muted"
                      >
                        {t("customers.openCustomer")}
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : customers.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            icon={<Users className="size-6" />}
            title={t("customers.empty")}
            body={t("customers.emptyBody")}
          />
        </div>
      ) : (
        <>
          <div className="mt-3 hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
            <table className="admin-table sticky-head w-full min-w-[640px] text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    t("common.name"),
                    t("common.phone"),
                    // The filter already shows the type, so the column is not needed.
                    ...(tier === "all" ? [t("customers.tier")] : []),
                    t("customers.ordersCount"),
                    t("customers.lastOrder"),
                  ].map((label) => (
                    <th key={label} className="px-3 py-2.5 text-start font-bold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => {
                  const orders = app.orders.filter(
                    (order) => phoneDigits(order.customerPhone) === phoneDigits(customer.phone),
                  );
                  const last = orders[0];
                  const customerTier = app.priceTiers[phoneDigits(customer.phone)] ?? "retail";
                  return (
                    <tr key={customer.id} className="border-t hover:bg-surface-muted/60">
                      <td className="px-3 py-2.5">
                        <Link
                          to="/admin/customers/$id"
                          params={{ id: customer.id }}
                          className="font-bold underline-offset-4 hover:underline"
                        >
                          {customer.name}
                        </Link>
                      </td>
                      <td className="ltr-iso px-3 py-2.5 text-muted-foreground">
                        {customer.phone}
                      </td>
                      {tier === "all" && (
                        <td className="px-3 py-2.5">
                          <TierBadge tier={customerTier} />
                        </td>
                      )}
                      <td className="ltr-iso px-3 py-2.5">{orders.length}</td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">
                        {last ? app.date(last.createdAt) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto md:hidden">
            {customers.map((customer) => {
              const orders = app.orders.filter(
                (order) => phoneDigits(order.customerPhone) === phoneDigits(customer.phone),
              );
              const customerTier = app.priceTiers[phoneDigits(customer.phone)] ?? "retail";
              return (
                <li key={customer.id}>
                  <Link
                    to="/admin/customers/$id"
                    params={{ id: customer.id }}
                    className="flex items-center gap-3 rounded-2xl border bg-card p-3"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs font-black">
                      {customer.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{customer.name}</p>
                      <p className="ltr-iso text-xs text-muted-foreground">{customer.phone}</p>
                    </div>
                    <span className="grid justify-items-end gap-1 text-xs font-bold text-muted-foreground">
                      {tier === "all" && <TierBadge tier={customerTier} />}
                      <span>
                        <span className="ltr-iso">{orders.length}</span>{" "}
                        {t("customers.ordersCount")}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}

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
    </AdminPage>
  );
}
