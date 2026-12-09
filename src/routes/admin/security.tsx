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
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-3xl border bg-card p-4">
          <h2 className="flex items-center gap-2 font-black">
            <LockKeyhole className="size-4 text-muted-foreground" aria-hidden />
            {t("security.password")}
          </h2>
          <form
            className="mt-3 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const nextErrors: typeof errors = {};
              if (next.length < 8) nextErrors.next = t("auth.passwordTooShort");
              if (next !== confirm) nextErrors.confirm = t("security.passwordMismatch");
              setErrors(nextErrors);
              if (Object.keys(nextErrors).length > 0) return;
              setCurrent("");
              setNext("");
              setConfirm("");
              toast.success(t("security.passwordChanged"));
            }}
          >
            <Field label={t("security.currentPassword")} htmlFor="current-pass">
              <Input
                id="current-pass"
                type="password"
                value={current}
                onChange={(event) => setCurrent(event.target.value)}
                className="h-11"
                autoComplete="current-password"
              />
            </Field>
            <Field label={t("security.newPassword")} htmlFor="new-pass" error={errors.next}>
              <Input
                id="new-pass"
                type="password"
                value={next}
                onChange={(event) => {
                  setNext(event.target.value);
                  setErrors((prev) => ({ ...prev, next: undefined }));
                }}
                className="h-11"
                autoComplete="new-password"
              />
            </Field>
            <Field
              label={t("security.confirmPassword")}
              htmlFor="confirm-pass"
              error={errors.confirm}
            >
              <Input
                id="confirm-pass"
                type="password"
                value={confirm}
                onChange={(event) => {
                  setConfirm(event.target.value);
                  setErrors((prev) => ({ ...prev, confirm: undefined }));
                }}
                className="h-11"
                autoComplete="new-password"
              />
            </Field>
            <Button type="submit" className="h-11 w-fit rounded-xl font-extrabold">
              {t("security.changePassword")}
            </Button>
          </form>
        </section>

        <section className="rounded-3xl border bg-card p-4">
          <h2 className="flex items-center gap-2 font-black">
            <ShieldCheck className="size-4 text-muted-foreground" aria-hidden />
            {t("security.twoStep")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("security.twoStepHint")}</p>

          {app.twoStep ? (
            <div className="mt-3 grid gap-2">
              <span className="flex items-center gap-1.5 rounded-xl bg-success-soft p-3 text-sm font-bold text-success">
                <Check className="size-4" aria-hidden />
                {t("security.twoStepOn")}
              </span>
              <Button
                variant="outline"
                onClick={() => {
                  const codes = makeCodes();
                  setRecovery(codes);
                  app.setTwoStep(true);
                }}
                className="h-11 w-fit rounded-xl"
              >
                {t("security.recoveryCodes")}
              </Button>
              <Button
                variant="outline"
                onClick={() => setRegenerate(true)}
                className="h-11 w-fit rounded-xl"
              >
                {t("security.regenerate")}
              </Button>
            </div>
          ) : (
            <Button
              onClick={() => setSetupOpen(true)}
              className="mt-3 h-11 w-fit rounded-xl font-extrabold"
            >
              {t("security.enableTwoStep")}
            </Button>
          )}
        </section>

        <section className="rounded-3xl border bg-card p-4 lg:col-span-2">
          <h2 className="font-black">{t("security.sessions")}</h2>
          <ul className="mt-2 grid gap-2">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border p-2.5 text-sm"
              >
                <Smartphone className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="font-bold">{session.device}</span>
                <span className="text-xs text-muted-foreground">{session.where}</span>
                {session.current && (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                    {t("security.thisDevice")}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <Button
            variant="outline"
            onClick={() => setSignOutOthers(true)}
            className="mt-3 h-10 rounded-xl"
          >
            {t("security.signOutOthers")}
          </Button>
        </section>
      </div>

      <Dialog open={setupOpen} onOpenChange={setSetupOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("security.enableTwoStep")}</DialogTitle>
            <DialogDescription>{t("security.scanQr")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed bg-surface-muted p-4">
              <QrCode className="size-24 text-foreground" aria-hidden />
              <p className="text-xs font-bold">{t("security.scanQr")}</p>
              <p className="text-[10px] text-muted-foreground">{t("security.qrPlaceholder")}</p>
            </div>
            <Field label={t("security.verifyCode")} htmlFor="setup-code" hint={t("auth.otpDemo")}>
              <Input
                id="setup-code"
                value={setupCode}
                onChange={(event) =>
                  setSetupCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                inputMode="numeric"
                className="ltr-iso h-11 text-center tracking-[0.4em]"
                placeholder="000000"
              />
            </Field>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSetupOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              disabled={setupCode !== DEMO_OTP}
              onClick={() => {
                app.setTwoStep(true);
                setRecovery(makeCodes());
                setSetupOpen(false);
                setSetupCode("");
                toast.success(t("security.twoStepOn"));
              }}
            >
              {t("auth.verify")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
    </AdminShell>
  );
}
