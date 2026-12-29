import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  changePasswordProblems,
  changePasswordServerError,
  type PasswordChangeErrors,
} from "@/modules/admin/security/password-change";

export function PasswordForm() {
  const { t } = useApp();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<PasswordChangeErrors>({});
  const [busy, setBusy] = useState(false);

  return (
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
            const nextErrors = changePasswordProblems(current, next, confirm, t);
            setErrors(nextErrors);
            if (Object.keys(nextErrors).length > 0) return;
            setBusy(true);
            void api
              .adminChangePassword(current, next)
              .then(() => {
                setCurrent("");
                setNext("");
                setConfirm("");
                setErrors({});
                toast.success(t("security.passwordChanged"));
              })
              .catch((error: unknown) => {
                setErrors(changePasswordServerError(error, t));
              })
              .finally(() => setBusy(false));
          }}
        >
          <Field
            label={t("security.currentPassword")}
            htmlFor="current-pass"
            error={errors.current}
            required
          >
            <Input
              id="current-pass"
              type="password"
              value={current}
              onChange={(event) => {
                setCurrent(event.target.value);
                setErrors((prev) => {
                  const nextErrors = { ...prev };
                  delete nextErrors.current;
                  delete nextErrors.form;
                  return nextErrors;
                });
              }}
              className="h-11"
              autoComplete="current-password"
              maxLength={128}
              disabled={busy}
            />
          </Field>
          <Field label={t("security.newPassword")} htmlFor="new-pass" error={errors.next} required>
            <Input
              id="new-pass"
              type="password"
              value={next}
              onChange={(event) => {
                setNext(event.target.value);
                setErrors((prev) => {
                  const nextErrors = { ...prev };
                  delete nextErrors.next;
                  delete nextErrors.form;
                  return nextErrors;
                });
              }}
              className="h-11"
              autoComplete="new-password"
              maxLength={128}
              disabled={busy}
            />
          </Field>
          <Field
            label={t("security.confirmPassword")}
            htmlFor="confirm-pass"
            error={errors.confirm}
            required
          >
            <Input
              id="confirm-pass"
              type="password"
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                setErrors((prev) => {
                  const nextErrors = { ...prev };
                  delete nextErrors.confirm;
                  delete nextErrors.form;
                  return nextErrors;
                });
              }}
              className="h-11"
              autoComplete="new-password"
              maxLength={128}
              disabled={busy}
            />
          </Field>
          {errors.form ? (
            <p role="alert" className="text-xs font-bold text-danger">
              {errors.form}
            </p>
          ) : null}
          <Button type="submit" className="h-11 w-fit rounded-xl font-extrabold" disabled={busy}>
            {busy ? t("security.changing") : t("security.changePassword")}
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
            التحقق بخطوتين عبر الخادم غير مفعّل بعد؛ الدخول يتم حالياً عبر البريد الإلكتروني وكلمة
            المرور.
          </span>
        </div>
      </section>
    </div>
  );
}
