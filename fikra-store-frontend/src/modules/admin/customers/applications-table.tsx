import type { MouseEvent } from "react";
import { Store } from "lucide-react";
import type { MerchantApplication } from "@/shared/lib/api";
import { formatIsoYmd } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { applicationMobileSurface } from "@/modules/admin/list/mobile-surfaces";
import { selectedRecordClass } from "@/modules/admin/record-workspace";
import { EmptyState } from "@/shared/kit";

function openFromRow(event: MouseEvent, open: () => void) {
  const target = event.target as HTMLElement;
  if (target.closest("button, a, input, select, [role='combobox'], [role='menuitem']")) return;
  open();
}

function statusLabel(t: (key: string) => string, status: MerchantApplication["status"]) {
  if (status === "approved") return t("customers.applicationApproved");
  if (status === "rejected") return t("customers.applicationRejected");
  return t("customers.applicationPending");
}

function statusTone(status: MerchantApplication["status"]) {
  if (status === "approved") return "bg-success-soft text-success";
  if (status === "rejected") return "bg-danger-soft text-danger";
  return "bg-accent text-accent-foreground";
}

function ApplicationStatusBadge({
  status,
  t,
}: {
  status: MerchantApplication["status"];
  t: (key: string) => string;
}) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", statusTone(status))}>
      {statusLabel(t, status)}
    </span>
  );
}

export function ApplicationsTable({
  applications,
  filtered,
  onOpen,
  selectedId,
  t,
}: {
  applications: MerchantApplication[];
  filtered: MerchantApplication[];
  onOpen: (id: string) => void;
  selectedId?: string | undefined;
  t: (key: string) => string;
}) {
  if (applications.length === 0) {
    return (
      <div className="mt-3">
        <EmptyState
          icon={<Store className="size-6" />}
          title={t("customers.applicationsEmpty")}
          body={t("customers.applicationsEmptyBody")}
        />
      </div>
    );
  }

  if (filtered.length === 0) {
    return (
      <div className="mt-3">
        <EmptyState
          title={t("customers.applicationsFilteredEmpty")}
          body={t("customers.applicationsSearch")}
        />
      </div>
    );
  }

  return (
    <>
      <div className="mt-3 hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
        <table className="admin-table sticky-head w-full min-w-160 text-sm">
          <thead className="bg-surface-muted text-xs text-muted-foreground">
            <tr>
              {[
                t("common.name"),
                t("customers.contactWhatsapp"),
                t("customers.storeName"),
                t("customers.city"),
                t("common.status"),
                t("customers.applicationDate"),
              ].map((label) => (
                <th key={label} className="px-3 py-2.5 text-start font-bold">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((application) => {
              const selected = application.id === selectedId;
              const name = application.fullName || application.phone;
              const whatsapp = application.whatsapp || application.phone;
              return (
                <tr
                  key={application.id}
                  aria-selected={selected}
                  onClick={(event) => openFromRow(event, () => onOpen(application.id))}
                  className={cn(
                    "cursor-pointer border-t transition hover:bg-surface-muted/60",
                    selected && selectedRecordClass,
                  )}
                >
                  <td className="px-3 py-2.5">
                    <span className="font-bold">{name}</span>
                  </td>
                  <td className="ltr-iso px-3 py-2.5 text-muted-foreground">{whatsapp}</td>
                  <td className="px-3 py-2.5">{application.storeName || "—"}</td>
                  <td className="px-3 py-2.5">{application.city || "—"}</td>
                  <td className="px-3 py-2.5">
                    <ApplicationStatusBadge status={application.status} t={t} />
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">
                    {formatIsoYmd(application.createdAt || application.updatedAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto md:hidden">
        {filtered.map((application) => {
          const selected = application.id === selectedId;
          const name = application.fullName || application.phone;
          const whatsapp = application.whatsapp || application.phone;
          return (
            <li key={application.id}>
              <button
                type="button"
                onClick={() => onOpen(application.id)}
                className={cn(
                  "flex w-full min-h-11 items-start gap-3 rounded-2xl p-3 text-start",
                  applicationMobileSurface(application.status),
                  selected && selectedRecordClass,
                )}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs font-black">
                  {name.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold leading-snug wrap-break-word">{name}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground wrap-break-word">
                    {application.storeName || (
                      <span className="ltr-iso tabular-nums">{whatsapp}</span>
                    )}
                  </p>
                </div>
                <span className="max-w-[5.5rem] grid shrink-0 justify-items-end gap-1 text-xs font-bold text-muted-foreground">
                  <ApplicationStatusBadge status={application.status} t={t} />
                  <span className="ltr-iso tabular-nums text-[11px] font-medium">
                    {formatIsoYmd(application.createdAt || application.updatedAt)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
