// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, UserCheck, Users } from "lucide-react";
import { PRICE_TIERS, type PriceTier } from "@/shared/lib/mock";
import { useState } from "react";
import { toast } from "sonner";
import type { MerchantApplication } from "@/shared/lib/api";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { phoneDigits } from "@/shared/lib/phone";
import { waLink } from "@/shared/lib/format";
import { AdminPage } from "@/modules/admin/AdminPage";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { ConfirmDialog, EmptyState } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

export function RejectApplicationDialog(props: Record<string, any>) {
  const { app, rejectTarget, setRejectTarget, t } = props;
  return (
    <>
<ConfirmDialog
        open={rejectTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
        title={t("customers.rejectTitle")}
        body={t("customers.rejectConfirm", {
          name: rejectTarget ? rejectTarget.fullName || rejectTarget.phone : "",
        })}
        confirmLabel={t("customers.rejectApplication")}
        destructive
        onConfirm={() => {
          if (!rejectTarget) return;
          const target = rejectTarget;
          setRejectTarget(null);
          void app
            .rejectMerchantApplication(target.id, "")
            .then(() => toast.success(t("customers.rejectDone")))
            .catch(() => toast.error(t("common.error")));
        }}
      />
    </>
  );
}
