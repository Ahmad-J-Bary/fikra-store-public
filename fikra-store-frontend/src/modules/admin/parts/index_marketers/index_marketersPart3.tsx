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

export function Index_marketersPart3(props: Record<string, any>) {
  const { busy, code, commissionPct, discountPct, edit, saveEdit, setCode, setCommissionPct, setDiscountPct, setEdit, t } = props;
  return (
    <>
<Dialog open={Boolean(edit)} onOpenChange={(open) => !open && setEdit(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {edit?.mode === "approve"
                ? t("adminMarketers.approveTitle")
                : t("adminMarketers.editTitle")}
            </DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              saveEdit();
            }}
          >
            <p className="text-xs text-muted-foreground">
              {edit?.row.fullName} — <span className="ltr-iso">{edit?.row.phone}</span>
            </p>
            <Field
              label={t("adminMarketers.code")}
              htmlFor="marketer-code"
              required
              hint={t("adminMarketers.codeHint")}
            >
              <Input
                id="marketer-code"
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                className="ltr-iso h-11 uppercase"
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("adminMarketers.discountPct")} htmlFor="marketer-discount" required>
                <Input
                  id="marketer-discount"
                  type="number"
                  min={1}
                  max={100}
                  step="0.5"
                  value={discountPct}
                  onChange={(event) => setDiscountPct(event.target.value)}
                  className="ltr-iso h-11"
                />
              </Field>
              <Field
                label={t("adminMarketers.commissionPct")}
                htmlFor="marketer-commission"
                required
              >
                <Input
                  id="marketer-commission"
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={commissionPct}
                  onChange={(event) => setCommissionPct(event.target.value)}
                  className="ltr-iso h-11"
                />
              </Field>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setEdit(null)}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {t("common.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
