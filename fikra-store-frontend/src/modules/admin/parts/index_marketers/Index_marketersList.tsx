// @ts-nocheck
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

export function Index_marketersList(props: Record<string, any>) {
  const { app, filtered, openApprove, openDetail, openEdit, reactivate, setConfirm, statusKey, statusTone, t } = props;
  return (
          <ul className="mt-3 grid gap-2 md:hidden">
            {filtered.map((row) => (
              <li key={row.id} className="rounded-2xl border bg-card p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{row.fullName}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      statusTone(row.status),
                    )}
                  >
                    {t(statusKey(row.status))}
                  </span>
                  <span className="ltr-iso ms-auto font-black">{row.code || "—"}</span>
                </div>
                <p className="ltr-iso mt-0.5 text-xs text-muted-foreground">{row.phone}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.colDiscount")}:{" "}
                    <b className="ltr-iso">{row.customerDiscountPct}%</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.colCommission")}:{" "}
                    <b className="ltr-iso">{row.commissionPct}%</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.colOrders")}: <b className="ltr-iso">{row.ordersCount}</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.colSales")}:{" "}
                    <b className="ltr-iso">{app.money(row.ordersTotalUsd)}</b>
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.commissionPending")}:{" "}
                    <b className="ltr-iso">{app.money(row.pendingUsd)}</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.commissionEarned")}:{" "}
                    <b className="ltr-iso">{app.money(row.earnedUsd)}</b>
                  </span>
                  <span className="rounded-lg bg-surface-muted px-2 py-1">
                    {t("adminMarketers.commissionPaid")}:{" "}
                    <b className="ltr-iso">{app.money(row.paidUsd)}</b>
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {row.status === "pending" && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => openApprove(row)}
                        className="h-9 rounded-lg px-3 text-xs font-bold"
                      >
                        {t("adminMarketers.approve")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirm({ type: "reject", row })}
                        className="h-9 rounded-lg px-3 text-xs font-bold text-danger"
                      >
                        {t("adminMarketers.reject")}
                      </Button>
                    </>
                  )}
                  {row.status === "active" && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(row)}
                        className="h-9 rounded-lg px-3 text-xs font-bold"
                      >
                        {t("common.edit")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirm({ type: "suspend", row })}
                        className="h-9 rounded-lg px-3 text-xs font-bold text-danger"
                      >
                        {t("adminMarketers.suspend")}
                      </Button>
                    </>
                  )}
                  {row.status === "suspended" && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => reactivate(row)}
                      className="h-9 rounded-lg px-3 text-xs font-bold"
                    >
                      {t("adminMarketers.reactivate")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openDetail(row)}
                    className="h-9 rounded-lg px-3 text-xs font-bold"
                  >
                    {t("adminMarketers.details")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>

  );
}
