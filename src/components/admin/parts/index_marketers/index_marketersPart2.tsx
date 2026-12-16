// @ts-nocheck
import { createFileRoute } from "@tanstack/react-router";
import { Handshake, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  api,
  type MarketerAdminOrder,
  type MarketerAdminRow,
  type MarketerDefaults,
  type MarketerStatus,
} from "@/lib/api";
import { useAdminPref } from "@/lib/admin-prefs";
import { useApp } from "@/lib/app-state";
import { cn } from "@/lib/utils";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSearch } from "@/components/admin/AdminToolbar";
import { ConfirmDialog, EmptyState, Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Index_marketersList } from "@/components/admin/parts/index_marketers/Index_marketersList";
export function Index_marketersPart2(props: Record<string, any>) {
  const { app, filtered, loading, openApprove, openDetail, openEdit, reactivate, rows, setConfirm, statusKey, statusTone, t } = props;
  return (
    <>
{loading ? (
        <div className="mt-8 flex justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            icon={<Handshake className="size-6" />}
            title={t("adminMarketers.empty")}
            body={t("adminMarketers.emptyBody")}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-3">
          <EmptyState title={t("adminMarketers.filteredEmpty")} body={t("adminMarketers.search")} />
        </div>
      ) : (
        <>
          <div className="mt-3 hidden overflow-auto rounded-2xl border bg-card md:block">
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
                {filtered.map((row) => (
                  <tr key={row.id} className="border-t align-top hover:bg-surface-muted/60">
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
                              onClick={() => openApprove(row)}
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
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => openEdit(row)}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold"
                            >
                              {t("common.edit")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirm({ type: "suspend", row })}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold text-danger"
                            >
                              {t("adminMarketers.suspend")}
                            </Button>
                          </>
                        )}
                        {row.status === "suspended" && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => reactivate(row)}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold"
                            >
                              {t("adminMarketers.reactivate")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => openEdit(row)}
                              className="h-8 rounded-lg px-2.5 text-xs font-bold"
                            >
                              {t("common.edit")}
                            </Button>
                          </>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openDetail(row)}
                          className="h-8 rounded-lg px-2.5 text-xs font-bold"
                        >
                          {t("adminMarketers.details")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Index_marketersList {...props} />
        </>
      )}
    </>
  );
}
