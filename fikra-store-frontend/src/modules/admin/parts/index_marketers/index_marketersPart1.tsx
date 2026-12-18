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
} from "@/shared/lib/api";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { AdminShell } from "@/modules/admin/AdminShell";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { ConfirmDialog, EmptyState, Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

export function Index_marketersPart1(props: Record<string, any>) {
  const { STATUS_VALUES, draftCommission, draftDiscount, q, saveDefaults, savingDefaults, setDraftCommission, setDraftDiscount, setQ, setStatus, status, statusKey, t } = props;
  return (
    <>
<div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <AdminSearch value={q} onChange={setQ} placeholder={t("adminMarketers.search")} />
        <Select
          value={status === "all" ? "" : status}
          onValueChange={(value) => setStatus((value || "all") as MarketerStatus | "all")}
        >
          <SelectTrigger
            className="h-11 w-full min-w-0 rounded-xl border bg-surface sm:w-48"
            aria-label={t("adminMarketers.colStatus")}
          >
            <SelectValue placeholder={t("adminMarketers.statusAll")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("adminMarketers.statusAll")}</SelectItem>
            {STATUS_VALUES.map((value) => (
              <SelectItem key={value} value={value}>
                {t(statusKey(value))}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <section className="mt-3 rounded-2xl border bg-card p-3">
        <h2 className="text-sm font-black">{t("adminMarketers.defaultsTitle")}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{t("adminMarketers.defaultsBody")}</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-[160px_160px_auto] sm:items-end">
          <Field label={t("adminMarketers.discountPct")} htmlFor="marketer-default-discount">
            <Input
              id="marketer-default-discount"
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={draftDiscount}
              onChange={(event) => setDraftDiscount(event.target.value)}
              className="ltr-iso h-10"
            />
          </Field>
          <Field label={t("adminMarketers.commissionPct")} htmlFor="marketer-default-commission">
            <Input
              id="marketer-default-commission"
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={draftCommission}
              onChange={(event) => setDraftCommission(event.target.value)}
              className="ltr-iso h-10"
            />
          </Field>
          <Button
            type="button"
            variant="outline"
            disabled={savingDefaults}
            onClick={saveDefaults}
            className="h-10 rounded-xl font-bold"
          >
            {savingDefaults ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {t("adminMarketers.saveDefaults")}
          </Button>
        </div>
      </section>
    </>
  );
}
