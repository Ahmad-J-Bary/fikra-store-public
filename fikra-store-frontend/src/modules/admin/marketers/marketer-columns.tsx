import { formatIsoYmd } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { AdminIdentityMobileCard } from "@/modules/admin/list/admin-identity-mobile-card";
import { marketerMobileSurface } from "@/modules/admin/list/mobile-surfaces";
import {
  MarketerRowActions,
  type MarketerTableProps,
} from "@/modules/admin/marketers/marketer-actions";

export function MarketerColumns({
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
          <li key={row.id}>
            <AdminIdentityMobileCard
              asButton={false}
              selected={selected}
              surfaceClassName={marketerMobileSurface(row.status)}
              initial={row.fullName.slice(0, 1)}
              title={row.fullName}
              subtitle={row.phone}
              badge={
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    statusTone(row.status),
                  )}
                >
                  {t(statusKey(row.status))}
                </span>
              }
              date={formatIsoYmd(row.createdAt)}
              trailing={
                <MarketerRowActions
                  row={row}
                  onOpen={onOpen}
                  onEdit={onEdit}
                  reactivate={reactivate}
                  setConfirm={setConfirm}
                  t={t}
                />
              }
              onOpen={() => onOpen(row)}
            />
          </li>
        );
      })}
    </ul>
  );
}
