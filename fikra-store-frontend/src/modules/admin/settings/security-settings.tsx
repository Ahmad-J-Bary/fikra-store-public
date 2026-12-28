import { useState } from "react";
import { PasswordForm } from "@/modules/admin/security/password-form";
import { RecoveryCodes } from "@/modules/admin/security/recovery-codes";
import { useApp } from "@/shared/lib/app-state";

const makeCodes = () =>
  Array.from({ length: 8 }).map(
    (_, index) =>
      `${(index + 1).toString().padStart(2, "0")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  );

export function SecuritySettings() {
  const { t } = useApp();
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [regenerate, setRegenerate] = useState(false);

  return (
    <>
      <PasswordForm />
      <RecoveryCodes {...{ makeCodes, recovery, regenerate, setRecovery, setRegenerate, t }} />
    </>
  );
}