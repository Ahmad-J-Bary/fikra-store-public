import { Ban, Check, Eye, MoreHorizontal, Pencil, RotateCcw, X } from "lucide-react";
import type { MarketerAdminRow, MarketerStatus } from "@/shared/lib/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export type MarketerConfirmState = { type: "reject" | "suspend"; row: MarketerAdminRow };

export type MarketerTableProps = {
  app: { money: (usd: number) => string; date: (iso: string) => string };
  filtered: MarketerAdminRow[];
  loading: boolean;
  onOpen: (row: MarketerAdminRow) => void;
  onEdit: (row: MarketerAdminRow) => void;
  reactivate: (row: MarketerAdminRow) => void;
  rows: MarketerAdminRow[];
  selectedId: string | undefined;
  setConfirm: (state: MarketerConfirmState | null) => void;
  statusKey: (status: MarketerStatus) => string;
  statusTone: (status: MarketerStatus) => string;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

export function MarketerRowActions({
  row,
  onOpen,
  onEdit,
  reactivate,
  setConfirm,
  t,
}: Pick<MarketerTableProps, "onOpen" | "onEdit" | "reactivate" | "setConfirm" | "t"> & {
  row: MarketerAdminRow;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("common.more")}
        className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onOpen(row)}>
          <Eye className="size-4" aria-hidden />
          {t("adminMarketers.view")}
        </DropdownMenuItem>
        {row.status === "pending" && (
          <>
            <DropdownMenuItem onSelect={() => onEdit(row)}>
              <Check className="size-4" aria-hidden />
              {t("adminMarketers.approve")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-danger"
              onSelect={() => window.setTimeout(() => setConfirm({ type: "reject", row }), 0)}
            >
              <X className="size-4" aria-hidden />
              {t("adminMarketers.reject")}
            </DropdownMenuItem>
          </>
        )}
        {row.status === "active" && (
          <DropdownMenuItem
            className="text-danger"
            onSelect={() => window.setTimeout(() => setConfirm({ type: "suspend", row }), 0)}
          >
            <Ban className="size-4" aria-hidden />
            {t("adminMarketers.suspend")}
          </DropdownMenuItem>
        )}
        {row.status === "suspended" && (
          <DropdownMenuItem onSelect={() => reactivate(row)}>
            <RotateCcw className="size-4" aria-hidden />
            {t("adminMarketers.reactivate")}
          </DropdownMenuItem>
        )}
        {row.status === "active" || row.status === "suspended" ? (
          <DropdownMenuItem onSelect={() => onEdit(row)}>
            <Pencil className="size-4" aria-hidden />
            {t("adminMarketers.edit")}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
