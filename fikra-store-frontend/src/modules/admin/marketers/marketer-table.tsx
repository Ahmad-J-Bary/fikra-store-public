// @ts-nocheck
import type { MouseEvent } from "react";
import { Handshake, Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { selectedRecordClass } from "@/modules/admin/record-workspace";
import { EmptyState } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { MarketerColumns } from "@/modules/admin/marketers/marketer-columns";

function openFromRow(event: MouseEvent, open: () => void) {
  const target = event.target as HTMLElement;
  if (target.closest("button, a, input, select, [role='combobox'], [role='menuitem']")) return;
  open();
}

export function MarketerTable(props: Record<string, any>) {
  const {
    app,
    filtered,
    loading,
    onOpen,
    reactivate,
    rows,
    selectedId,
    setConfirm,
    statusKey,
    statusTone,
    t,
  } = props;
  return (
    <>
      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Handshake className="size-6" />}
          title={t("adminMarketers.empty")}
          body={t("adminMarketers.emptyBody")}
        />
      ) : filtered.length === 0 ? (
        <EmptyState title={t("adminMarketers.filteredEmpty")} body={t("adminMarketers.search")} />
      ) : (
        <>
          <div className="hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
            <table className="admin-table w-full min-w-[860px] text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    t("adminMarketers.colName"),
                    t("adminMarketers.colCode"),
                    t("adminMarketers.colStatus"),
                    t("adminMarketers.colDiscount"),
                    t("adminMarketers.colCommission"),
                    t("adminMarketers.colOrders"),
                    t("adminMarketers.colSales"),
                    t("adminMarketers.colEarnings"),
                    t("common.actions"),
                  ].map((label) => (
                    <th key={label} className="px-3 py-2.5 text-start font-bold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const selected = row.id === selectedId;
                  return (
                    <tr
                      key={row.id}
                      aria-selected={selected}
                      onClick={(event) => openFromRow(event, () => onOpen(row))}
                      className={cn(
                        "cursor-pointer border-t align-top transition hover:bg-surface-muted/60",
                        selected && selectedRecordClass,
                      )}
                    >
                      <td className="px-3 py-2.5">
                        <span className="block font-bold">{row.fullName}</span>
                        <span className="ltr-iso block text-xs text-muted-foreground">
                          {row.phone}
                        </span>
                      </td>
                      <td className="ltr-iso px-3 py-2.5 font-bold">{row.code || "—"}</td>
                      <td className="px-3 py-2.5">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px] font-bold",
                            statusTone(row.status),
                          )}
                        >
                          {t(statusKey(row.status))}
                        </span>
                      </td>
                      <td className="ltr-iso px-3 py-2.5">{row.customerDiscountPct}%</td>
                      <td className="ltr-iso px-3 py-2.5">{row.commissionPct}%</td>
                      <td className="ltr-iso px-3 py-2.5">{row.ordersCount}</td>
                      <td className="ltr-iso px-3 py-2.5">{app.money(row.ordersTotalUsd)}</td>
                      <td className="px-3 py-2.5 text-xs">
                        <span className="block">
                          {t("marketer.statsPending")}:{" "}
                          <span className="ltr-iso font-bold">{app.money(row.pendingUsd)}</span>
                        </span>
                        <span className="block">
                          {t("marketer.statsEarned")}:{" "}
                          <span className="ltr-iso font-bold">{app.money(row.earnedUsd)}</span>
                        </span>
                        <span className="block">
                          {t("marketer.statsPaid")}:{" "}
                          <span className="ltr-iso font-bold">{app.money(row.paidUsd)}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {row.status === "pending" && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => onOpen(row)}
                                className="h-8 rounded-lg px-2.5 text-xs font-bold"
                              >
                                {t("adminMarketers.approve")}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setConfirm({ type: "reject", row })}
                                className="h-8 rounded-lg px-2.5 text-xs font-bold text-danger"
                              >
                                {t("adminMarketers.reject")}
                              </Button>
                            </>
                          )}
                          {row.status === "active" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirm({ type: "suspend", row })}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold text-danger"
                            >
                              {t("adminMarketers.suspend")}
                            </Button>
                          )}
                          {row.status === "suspended" && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => reactivate(row)}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold"
                            >
                              {t("adminMarketers.reactivate")}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <MarketerColumns {...props} />
        </>
      )}
    </>
  );
}
