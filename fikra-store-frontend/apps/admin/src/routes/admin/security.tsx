import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { useApp } from "@/shared/lib/app-state";
import { AdminPage } from "@/modules/admin/AdminPage";
import { PasswordForm } from "@/modules/admin/security/password-form";
import { RecoveryCodes } from "@/modules/admin/security/recovery-codes";

export const Route = createFileRoute("/admin/security")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/settings/$section", params: { section: "security" } });
  },
  head: () => ({ meta: [{ title: "الأمان | إدارة المتجر" }] }),
  component: SecurityPage,
});

const makeCodes = () =>
  Array.from({ length: 8 }).map(
    (_, index) =>
      `${(index + 1).toString().padStart(2, "0")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  );

function SecurityPage() {
  const { t } = useApp();
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [regenerate, setRegenerate] = useState(false);

  return (
    <AdminPage title={t("security.title")} fill={false}>
      <PasswordForm />
      <RecoveryCodes {...{ makeCodes, recovery, regenerate, setRecovery, setRegenerate, t }} />
    </AdminPage>
  );
}
