import type { MouseEvent } from "react";
import { Handshake, Loader2 } from "lucide-react";
import { formatIsoYmd } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { selectedRecordClass } from "@/modules/admin/record-workspace";
import { EmptyState } from "@/shared/kit";
import { MarketerColumns } from "@/modules/admin/marketers/marketer-columns";
import {
  MarketerRowActions,
  type MarketerTableProps,
} from "@/modules/admin/marketers/marketer-actions";

function openFromRow(event: MouseEvent, open: () => void) {
  const target = event.target as HTMLElement;
  if (target.closest("button, a, input, select, [role='combobox'], [role='menuitem']")) return;
  open();
}

export function MarketerTable(props: MarketerTableProps) {
  const {
    app,
    filtered,
    loading,
    onOpen,
    onEdit,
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
          <div className="mt-3 hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
            <table className="admin-table sticky-head w-full min-w-[1100px] text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    t("adminMarketers.colName"),
                    t("adminMarketers.colCode"),
                    t("adminMarketers.colStatus"),
                    t("adminMarketers.colDiscount"),
                    t("adminMarketers.colPersonal"),
                    t("adminMarketers.colOrders"),
                    t("adminMarketers.colSales"),
                    t("adminMarketers.colJoined"),
                  ].map((label) => (
                    <th key={label} className="px-3 py-2.5 text-start font-bold">
                      {label}
                    </th>
                  ))}
                  <th className="w-10 px-2 py-2.5">
                    <span className="sr-only">{t("common.actions")}</span>
                  </th>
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
                      <td
                        className={cn(
                          "ltr-iso px-3 py-2.5 font-bold",
                          row.codeActive === false && "text-muted-foreground line-through",
                        )}
                      >
                        {row.code || "—"}
                      </td>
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
                      <td
                        className={cn(
                          "ltr-iso px-3 py-2.5",
                          row.personalDiscountEnabled
                            ? "font-bold"
                            : "text-muted-foreground line-through",
                        )}
                        title={
                          row.personalDiscountEnabled
                            ? t("adminMarketers.personalOn")
                            : t("adminMarketers.personalOff")
                        }
                      >
                        {row.personalDiscountPct ?? 0}%
                      </td>
                      <td className="ltr-iso px-3 py-2.5">{row.ordersCount}</td>
                      <td className="ltr-iso px-3 py-2.5">{app.money(row.ordersTotalUsd)}</td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">
                        {formatIsoYmd(row.createdAt)}
                      </td>
                      <td className="px-2 py-2">
                        <MarketerRowActions
                          row={row}
                          onOpen={onOpen}
                          onEdit={onEdit}
                          reactivate={reactivate}
                          setConfirm={setConfirm}
                          t={t}
                        />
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
