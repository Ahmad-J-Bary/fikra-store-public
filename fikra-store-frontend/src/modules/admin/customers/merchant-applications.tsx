// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, UserCheck, Users } from "lucide-react";
import { PRICE_TIERS, type PriceTier } from "@/shared/lib/mock";
import { useState } from "react";
import { toast } from "sonner";
import type { MerchantApplication } from "@/shared/lib/api";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { phoneDigits } from "@/shared/lib/phone";
import { waLink } from "@/shared/lib/format";
import { AdminPage } from "@/modules/admin/AdminPage";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { ConfirmDialog, EmptyState } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

export function MerchantApplications(props: Record<string, any>) {
  const {
    AppStatusBadge,
    TierBadge,
    app,
    approve,
    customers,
    digits,
    setRejectTarget,
    t,
    tab,
    tier,
  } = props;
  return (
    <>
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
            <table className="admin-table sticky-head w-full min-w-160 text-sm">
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
    </>
  );
}
