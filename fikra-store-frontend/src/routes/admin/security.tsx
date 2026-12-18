import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, Download, LockKeyhole, QrCode, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { DEMO_OTP } from "@/shared/lib/store-config";
import { AdminShell } from "@/modules/admin/AdminShell";
import { ConfirmDialog, Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { PasswordForm } from "@/modules/admin/security/password-form";
import { RecoveryCodes } from "@/modules/admin/security/recovery-codes";

export const Route = createFileRoute("/admin/security")({
  head: () => ({ meta: [{ title: "الأمان | إدارة المتجر" }] }),
  component: SecurityPage,
});

const makeCodes = () =>
  Array.from({ length: 8 }).map(
    (_, index) =>
      `${(index + 1).toString().padStart(2, "0")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  );

function SecurityPage() {
  const app = useApp();
  const { t } = app;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ next?: string | undefined; confirm?: string | undefined }>(
    {},
  );
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupCode, setSetupCode] = useState("");
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [regenerate, setRegenerate] = useState(false);
  const [signOutOthers, setSignOutOthers] = useState(false);

  const sessions = [
    { id: "s1", device: "هذا الجهاز — Chrome", where: "دمشق", current: true },
    { id: "s2", device: "iPhone — Safari", where: "حلب", current: false },
    { id: "s3", device: "Windows — Edge", where: "حمص", current: false },
  ];

  return (
    <AdminShell
      title={t("security.title")}
      description={t("security.body")}
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <span aria-hidden>›</span>
          <span className="font-bold text-foreground">{t("security.title")}</span>
        </nav>
      }
    >
      <PasswordForm {...{ app, confirm, current, errors, makeCodes, next, sessions, setConfirm, setCurrent, setErrors, setNext, setRecovery, setRegenerate, setSetupCode, setSetupOpen, setSignOutOthers, setupCode, setupOpen, t }} />

      <RecoveryCodes {...{ makeCodes, recovery, regenerate, setRecovery, setRegenerate, setSignOutOthers, signOutOthers, t }} />
    </AdminShell>
  );
}
