// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, UserCheck, Users } from "lucide-react";
import { PRICE_TIERS, type PriceTier } from "@/lib/mock";
import { useState } from "react";
import { toast } from "sonner";
import type { MerchantApplication } from "@/lib/api";
import { useAdminPref } from "@/lib/admin-prefs";
import { useApp } from "@/lib/app-state";
import { phoneDigits } from "@/lib/phone";
import { waLink } from "@/lib/format";
import { AdminPage } from "@/components/admin/AdminPage";
import { AdminSearch } from "@/components/admin/AdminToolbar";
import { ConfirmDialog, EmptyState } from "@/components/kit";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function Index_customersPart2(props: Record<string, any>) {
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
