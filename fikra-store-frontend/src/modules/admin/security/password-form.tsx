// @ts-nocheck
import { Check, Copy, Download, LockKeyhole, QrCode, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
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

export function PasswordForm(props: Record<string, any>) {
  const { app, confirm, current, errors, makeCodes, next, sessions, setConfirm, setCurrent, setErrors, setNext, setRecovery, setRegenerate, setSetupCode, setSetupOpen, setSignOutOthers, setupCode, setupOpen, t } = props;
  return (
    <>
<div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-2xl border bg-card p-4">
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

        <section className="rounded-2xl border bg-card p-4">
          <h2 className="flex items-center gap-2 font-black">
            <ShieldCheck className="size-4 text-muted-foreground" aria-hidden />
            {t("security.twoStep")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("security.twoStepHint")}</p>

          <div className="mt-3 grid gap-2">
            <span className="rounded-xl bg-surface-muted p-3 text-xs font-bold text-muted-foreground">
              التحقق بخطوتين عبر الخادم غير مفعّل بعد؛ الدخول يتم حالياً عبر البريد الإلكتروني وكلمة المرور.
            </span>
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-4 lg:col-span-2">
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
    </>
  );
}
