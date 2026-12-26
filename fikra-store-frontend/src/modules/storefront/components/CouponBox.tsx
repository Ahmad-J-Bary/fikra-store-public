import { Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

/** The discount-code field: type a marketer code, apply it, or remove it. */
export function CouponBox() {
  const app = useApp();
  const { t } = app;
  const inputId = useId();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  if (app.coupon) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-success-soft px-3 py-2.5 text-xs font-bold text-success">
        <span>{t("coupon.applied", { code: app.coupon.code, pct: app.coupon.pct })}</span>
        <button
          type="button"
          onClick={() => app.removeCoupon()}
          className="min-h-8 rounded-lg border border-current/30 px-2.5 font-bold"
        >
          {t("coupon.remove")}
        </button>
      </div>
    );
  }

  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!code.trim() || busy) return;
        setBusy(true);
        void app
          .applyCoupon(code)
          .then(() => {
            setCode("");
            toast.success(t("common.done"));
          })
          .catch((error: unknown) => {
            const code =
              error && typeof error === "object" && "code" in error ? String(error.code) : "";
            toast.error(
              code === "coupon_inactive"
                ? t("coupon.inactive")
                : code === "coupon_expired"
                  ? t("coupon.expired")
                  : code === "coupon_not_started"
                    ? t("coupon.notStarted")
                    : t("coupon.invalid"),
            );
          })
          .finally(() => setBusy(false));
      }}
    >
      <label className="sr-only" htmlFor={inputId}>
        {t("coupon.label")}
      </label>
      <Input
        id={inputId}
        value={code}
        onChange={(event) => setCode(event.target.value)}
        placeholder={t("coupon.placeholder")}
        autoComplete="off"
        className="ltr-iso h-11 flex-1 rounded-full bg-surface-muted px-4 text-start uppercase"
      />
      <Button
        type="submit"
        disabled={busy || !code.trim()}
        className="h-11 shrink-0 rounded-full bg-ink px-5 text-sm font-extrabold text-ink-foreground hover:bg-ink/90"
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : t("coupon.apply")}
      </Button>
    </form>
  );
}
