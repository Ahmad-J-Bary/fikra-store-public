// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, Download, LockKeyhole, QrCode, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { DEMO_OTP } from "@/lib/store-config";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog, Field } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function Security_adminPart2(props: Record<string, any>) {
  const { makeCodes, recovery, regenerate, setRecovery, setRegenerate, setSignOutOthers, signOutOthers, t } = props;
  return (
    <>
<Dialog open={recovery !== null} onOpenChange={(open) => !open && setRecovery(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("security.recoveryCodes")}</DialogTitle>
            <DialogDescription>{t("security.recoveryHint")}</DialogDescription>
          </DialogHeader>
          <ul className="ltr-iso grid grid-cols-2 gap-1.5 rounded-xl bg-surface-muted p-3 text-xs font-bold">
            {(recovery ?? []).map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText((recovery ?? []).join("\n"));
                  toast.success(t("common.copied"));
                } catch {
                  toast.error(t("common.error"));
                }
              }}
            >
              <Copy className="size-4" aria-hidden />
              {t("common.copy")}
            </Button>
            <Button
              onClick={() => {
                const blob = new Blob([(recovery ?? []).join("\n")], { type: "text/plain" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = "fikra-recovery-codes.txt";
                link.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download className="size-4" aria-hidden />
              {t("common.download")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={regenerate}
        onOpenChange={setRegenerate}
        title={t("security.regenerate")}
        body={t("security.regenerateBody")}
        confirmLabel={t("security.regenerate")}
        destructive
        onConfirm={() => setRecovery(makeCodes())}
      />

      <ConfirmDialog
        open={signOutOthers}
        onOpenChange={setSignOutOthers}
        title={t("security.signOutOthers")}
        body={t("security.thisDevice")}
        confirmLabel={t("security.signOutOthers")}
        onConfirm={() => toast.success(t("security.signOutOthersDone"))}
      />
    </>
  );
}
