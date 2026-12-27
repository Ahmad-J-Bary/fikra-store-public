import type { MouseEvent } from "react";
import { cn } from "@/shared/lib/utils";
import { selectedRecordClass } from "@/modules/admin/record-workspace";
import {
  MarketerRowActions,
  type MarketerTableProps,
} from "@/modules/admin/marketers/marketer-actions";

function openFromRow(event: MouseEvent, open: () => void) {
  const target = event.target as HTMLElement;
  if (target.closest("button, a, input, select, [role='combobox'], [role='menuitem']")) return;
  open();
}

export function MarketerColumns({
  app,
  filtered,
  onOpen,
  onEdit,
  reactivate,
  selectedId,
  setConfirm,
  statusKey,
  statusTone,
  t,
}: MarketerTableProps) {
  return (
    <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto md:hidden">
      {filtered.map((row) => {
        const selected = row.id === selectedId;
        return (
          <li
            key={row.id}
            onClick={(event) => openFromRow(event, () => onOpen(row))}
            className={cn(
              "cursor-pointer rounded-2xl border bg-card p-3 transition",
              selected && selectedRecordClass,
            )}
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-black">
                {row.fullName.slice(0, 1)}
              </span>
              <div className="grid min-w-0 flex-1 gap-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpen(row)}
                    className="truncate text-start text-sm font-bold hover:underline"
                  >
                    {row.fullName}
                  </button>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      statusTone(row.status),
                    )}
                  >
                    {t(statusKey(row.status))}
                  </span>
                </div>
                <p className="ltr-iso truncate text-xs text-muted-foreground">{row.phone}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  <span>
                    {t("adminMarketers.colCode")}:{" "}
                    <b
                      className={cn(
                        "ltr-iso",
                        row.codeActive === false
                          ? "text-muted-foreground line-through"
                          : "text-foreground",
                      )}
                    >
                      {row.code || "—"}
                    </b>
                  </span>
                  <span>
                    {t("adminMarketers.colDiscount")}:{" "}
                    <b className="ltr-iso text-foreground">{row.customerDiscountPct}%</b>
                  </span>
                  <span>
                    {t("adminMarketers.colPersonal")}:{" "}
                    <b
                      className={cn(
                        "ltr-iso",
                        row.personalDiscountEnabled
                          ? "text-foreground"
                          : "text-muted-foreground line-through",
                      )}
                      title={
                        row.personalDiscountEnabled
                          ? t("adminMarketers.personalOn")
                          : t("adminMarketers.personalOff")
                      }
                    >
                      {row.personalDiscountPct ?? 0}%
                    </b>
                  </span>
                  <span>
                    {t("adminMarketers.colOrders")}:{" "}
                    <b className="ltr-iso text-foreground">{row.ordersCount}</b>
                  </span>
                  <span>
                    {t("adminMarketers.colSales")}:{" "}
                    <b className="ltr-iso text-foreground">{app.money(row.ordersTotalUsd)}</b>
                  </span>
                  <span>
                    {t("adminMarketers.colJoined")}:{" "}
                    <b className="text-foreground">{app.date(row.createdAt)}</b>
                  </span>
                </div>
              </div>
              <MarketerRowActions
                row={row}
                onOpen={onOpen}
                onEdit={onEdit}
                reactivate={reactivate}
                setConfirm={setConfirm}
                t={t}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
