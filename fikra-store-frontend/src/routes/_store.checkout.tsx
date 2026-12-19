import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronLeft, Loader2, Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { otpErrorMessage } from "@/shared/lib/otp-errors";
import { api, ApiError, ITEM_UNAVAILABLE, mediaUrl } from "@/shared/lib/api";
import { finalUsd } from "@/shared/lib/mock";
import { cartLineKey } from "@/app/contexts/model";
import { cn } from "@/shared/lib/utils";
import { EmptyState, Field, Money, Skeleton } from "@/shared/kit";
import { useSimulatedLoad } from "@/shared/lib/use-simulated-load";
import { ProductArt } from "@/modules/storefront/components/ProductArt";
import { CouponBox } from "@/modules/storefront/components/CouponBox";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";

export const Route = createFileRoute("/_store/checkout")({
  head: () => ({ meta: [{ title: "إتمام الطلب | متجر فكرة" }] }),
  component: CheckoutPage,
});

type Errors = Partial<Record<"name" | "phone" | "city" | "address" | "otp", string | undefined>>;

function CheckoutPage() {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const loading = useSimulatedLoad(420);

  const signedIn = app.role === "customer" && app.customer !== null;
  const [step, setStep] = useState<1 | 2 | 3>(signedIn ? 2 : 1);
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [name, setName] = useState(app.customer?.name ?? "");
  const [phone, setPhone] = useState(app.customer?.phone ?? "+963");
  const [city, setCity] = useState(app.addresses[0]?.city ?? "");
  const [address, setAddress] = useState(app.addresses[0]?.address ?? "");
  const [note, setNote] = useState(app.cartNote);
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);

  const blocked = app.cartDetails.length === 0 || !app.canOrder || app.cartHasSoldOut;
  const total = app.cartGrandTotalUsd;

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-6">
        <Skeleton className="h-8 w-48" />
        <div className="mt-4 grid gap-3">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (app.cartDetails.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <EmptyState
          title={t("cart.emptyTitle")}
          body={t("cart.emptyBody")}
          action={
            <Button asChild>
              <Link to="/shop">{t("cart.continue")}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const validateContact = () => {
    const next: Errors = {};
    if (!name.trim()) next.name = t("checkout.requiredField");
    if (!/^\+?\d{8,15}$/.test(phone.replace(/[\s-]/g, ""))) next.phone = t("checkout.phoneInvalid");
    if (!city.trim()) next.city = t("checkout.requiredField");
    if (!address.trim()) next.address = t("checkout.requiredField");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const sendOtp = async () => {
    if (!/^\+?\d{8,15}$/.test(phone.replace(/[\s-]/g, ""))) {
      setErrors((prev) => ({ ...prev, phone: t("checkout.phoneInvalid") }));
      return;
    }
    setErrors((prev) => ({ ...prev, phone: undefined, otp: undefined }));
    setSending(true);
    try {
      const sent = await api.requestOtp(phone);
      setCodeSent(true);
      setDevCode(sent.code ?? null);
      setCode("");
      toast.success(`${t("auth.otpSent")} ${phone}`);
    } catch (error) {
      setErrors((prev) => ({ ...prev, phone: otpErrorMessage(error, t) }));
    } finally {
      setSending(false);
    }
  };

  const verifyOtp = async () => {
    if (code.trim().length !== 6) {
      setErrors((prev) => ({ ...prev, otp: t("auth.wrongCode") }));
      return;
    }
    setErrors((prev) => ({ ...prev, otp: undefined }));
    setOtpBusy(true);
    try {
      const result = await api.verifyOtp(phone, code.trim());
      app.signInCustomer({ name: name.trim() || result.user.fullName || "عميل", phone });
      setStep(2);
    } catch (error) {
      setErrors((prev) => ({ ...prev, otp: otpErrorMessage(error, t) }));
    } finally {
      setOtpBusy(false);
    }
  };

  const steps = [
    { id: 1, label: t("checkout.stepVerify") },
    { id: 2, label: t("checkout.stepContact") },
    { id: 3, label: t("checkout.stepReview") },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link to="/cart" className="hover:text-foreground">
          {t("cart.title")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("checkout.title")}</span>
      </nav>

      <h1 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">{t("checkout.title")}</h1>

      <ol className="mt-4 grid gap-1.5 sm:grid-cols-3">
        {steps.map((item) => (
          <li
            key={item.id}
            className={cn(
              "flex items-center gap-2 rounded-xl px-2 py-1.5 text-xs font-bold",
              step === item.id
                ? "bg-primary text-primary-foreground"
                : step > item.id
                  ? "bg-success-soft text-success"
                  : "bg-muted text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-black",
                step > item.id ? "bg-success text-on-success" : "bg-muted",
              )}
            >
              {step > item.id ? <Check className="size-3.5" aria-hidden /> : item.id}
            </span>
            <span className="truncate">{item.label}</span>
          </li>
        ))}
      </ol>

      {blocked && (
        <div
          role="alert"
          className="mt-4 rounded-2xl bg-danger-soft p-3 text-sm font-bold text-danger"
        >
          {!app.canOrder
            ? t("checkout.paused")
            : app.cartDetails.length === 0
              ? t("cart.emptyTitle")
              : t("checkout.blockedSoldOut")}
        </div>
      )}

      {!signedIn ? (
        <>
          <section className={cn("mt-4 rounded-3xl border bg-card p-4", step !== 1 && "hidden")}>
            <h2 className="text-sm font-black">{t("checkout.stepVerify")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t("checkout.verifyBody")}</p>
            <div className="mt-3 grid gap-3">
              <Field label={t("common.phone")} htmlFor="checkout-phone" error={errors.phone}>
                <Input
                  id="checkout-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  inputMode="tel"
                  className="ltr-iso h-11"
                  placeholder="+963 9xx xxx xxx"
                  autoComplete="tel"
                />
              </Field>
              {codeSent && (
                <div className="grid gap-1.5">
                  <span className="text-sm font-bold">{t("auth.otpTitle")}</span>
                  <InputOTP
                    maxLength={6}
                    value={code}
                    onChange={setCode}
                    containerClassName="justify-start"
                    aria-label={t("auth.otpTitle")}
                  >
                    <InputOTPGroup className="ltr-iso">
                      {[0, 1, 2, 3, 4, 5].map((index) => (
                        <InputOTPSlot
                          key={index}
                          index={index}
                          className="size-11 rounded-lg border-y border-s first:border-s"
                        />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                  {devCode ? (
                    <p className="rounded-xl bg-surface-muted px-3 py-2 text-sm font-bold">
                      {t("auth.otpDevCode")} <span className="ltr-iso">{devCode}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">{t("auth.otpDemo")}</p>
                  )}
                  {errors.otp && (
                    <p role="alert" className="text-xs font-bold text-danger">
                      {errors.otp}
                    </p>
                  )}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {!codeSent ? (
                  <Button
                    onClick={() => void sendOtp()}
                    disabled={sending}
                    className="h-11 rounded-xl px-4 font-extrabold"
                  >
                    {sending ? t("auth.sending") : t("auth.sendCode")}
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={() => void verifyOtp()}
                      disabled={otpBusy}
                      className="h-11 rounded-xl px-4 font-extrabold"
                    >
                      {otpBusy ? t("auth.sending") : t("auth.verify")}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => void sendOtp()}
                      disabled={sending}
                      className="h-11 rounded-xl px-4 font-bold"
                    >
                      {sending ? t("auth.sending") : t("auth.resend")}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </section>

          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl bg-surface-muted px-3 text-xs font-bold text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            {t("checkout.secureNote")}
          </label>
        </>
      ) : (
        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-success-soft px-3 py-2 text-xs font-bold text-success">
          <Lock className="size-4" aria-hidden />
          {t("checkout.verifiedPhone")}: <span className="ltr-iso">{app.customer?.phone}</span>
        </div>
      )}

      <section className={cn("mt-4 rounded-3xl border bg-card p-4", step !== 2 && "hidden")}>
        <h2 className="text-sm font-black">{t("checkout.stepContact")}</h2>
        <div className="mt-3 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("common.name")} htmlFor="checkout-name" error={errors.name} required>
              <Input
                id="checkout-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-11"
                autoComplete="name"
                placeholder="سارة الحلبي"
              />
            </Field>
            <Field label={t("checkout.verifiedPhone")} htmlFor="checkout-verified">
              <Input
                id="checkout-verified"
                value={phone}
                readOnly
                disabled
                className="ltr-iso h-11"
              />
            </Field>
          </div>

          {app.addresses.length > 0 && (
            <div className="grid gap-1.5">
              <span className="text-sm font-bold">{t("checkout.savedAddresses")}</span>
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {app.addresses.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCity(item.city);
                      setAddress(item.address);
                    }}
                    className={cn(
                      "min-w-40 shrink-0 rounded-xl border p-2.5 text-start text-xs",
                      city === item.city && address === item.address
                        ? "border-primary bg-accent/40"
                        : "bg-surface hover:bg-muted",
                    )}
                  >
                    <span className="block font-bold">{item.label}</span>
                    <span className="block text-muted-foreground">{item.city}</span>
                    <span className="block text-muted-foreground">{item.address}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <Field label={t("checkout.city")} htmlFor="checkout-city" error={errors.city} required>
            <Input
              id="checkout-city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              className="h-11"
              placeholder={t("checkout.cityPlaceholder")}
              autoComplete="address-level2"
            />
          </Field>
          <Field
            label={t("checkout.address")}
            htmlFor="checkout-address"
            error={errors.address}
            required
          >
            <Input
              id="checkout-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="h-11"
              placeholder={t("checkout.addressPlaceholder")}
              autoComplete="street-address"
            />
          </Field>
          <Field label={t("common.notes")} htmlFor="checkout-note" hint={t("common.optional")}>
            <Textarea
              id="checkout-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              placeholder={t("cart.notePlaceholder")}
            />
          </Field>

          <div className="flex gap-2">
            {!signedIn && (
              <Button variant="outline" onClick={() => setStep(1)} className="h-11 rounded-xl">
                {t("common.back")}
              </Button>
            )}
            <Button
              onClick={() => {
                if (!validateContact()) return;
                setStep(3);
              }}
              className="h-11 flex-1 rounded-xl font-extrabold"
            >
              {t("common.next")}
            </Button>
          </div>
        </div>
      </section>

      <section className={cn("mt-4 rounded-3xl border bg-card p-4", step !== 3 && "hidden")}>
        <h2 className="text-sm font-black">{t("checkout.stepReview")}</h2>
        <ul className="mt-3 grid gap-2">
          {app.cartDetails.map(({ product, color, colorId, qty, lineUsd }) => (
            <li
              key={cartLineKey({ productId: product.id, colorId })}
              className="flex items-center gap-3 rounded-2xl border p-2"
            >
              <span className="size-14 overflow-hidden rounded-xl">
                {color?.image ? (
                  <img
                    src={mediaUrl(color.image)}
                    alt={product.name.ar}
                    loading="lazy"
                    className="size-full object-cover"
                  />
                ) : (
                  <ProductArt product={product} className="size-full" iconClass="size-6" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-bold">{product.name.ar}</p>
                {color && (
                  <p className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <span
                      aria-hidden
                      className="size-3.5 shrink-0 overflow-hidden rounded-full border"
                      style={color.hex ? { background: color.hex } : undefined}
                    >
                      {!color.hex && (
                        <span className="grid size-full place-items-center bg-secondary text-[8px] text-foreground">
                          {color.name.slice(0, 1)}
                        </span>
                      )}
                    </span>
                    {t("product.color")}: {color.name}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  <span className="ltr-iso">{qty}</span> × <Money usd={finalUsd(product)} />
                </p>
              </div>
              <span className="text-sm font-extrabold">
                <Money usd={lineUsd} />
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-3 grid gap-2 rounded-2xl bg-surface-muted p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span>{t("cart.subtotal")}</span>
            <span className="font-bold">
              <Money usd={app.cartTotalUsd} />
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 font-bold">
            <span>{t("coupon.discountRow")}</span>
            <span className={cn(app.coupon && app.couponDiscountUsd > 0 && "text-success")}>
              {app.coupon && app.couponDiscountUsd > 0 ? (
                <Money usd={app.couponDiscountUsd} minus />
              ) : (
                <Money usd={0} />
              )}
            </span>
          </div>
          <div className="flex items-center justify-between border-t pt-2 font-bold">
            <span>{t("common.total")}</span>
            <span className="text-lg font-black">
              <Money usd={total} />
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{t("checkout.invoiceNote")}</p>
          <p className="text-xs text-muted-foreground">{t("store.footerNote")}</p>
        </div>

        <div className="mt-3 grid gap-1.5">
          <span className="text-xs font-bold">{t("coupon.label")}</span>
          <CouponBox />
        </div>

        {note.trim() && (
          <p className="mt-2 rounded-xl border p-2 text-xs">
            <span className="font-bold">{t("cart.orderNote")}:</span> {note}
          </p>
        )}

        <div className="mt-3 flex gap-2">
          <Button variant="outline" onClick={() => setStep(2)} className="h-12 rounded-xl">
            {t("common.back")}
          </Button>
          <Button
            disabled={placing || blocked}
            onClick={() => {
              setPlacing(true);
              void app
                .placeOrder({
                  name: name.trim(),
                  phone,
                  city: city.trim(),
                  address: address.trim(),
                  note: note.trim(),
                  discountCode: app.coupon?.code,
                  expectedTotal: total,
                })
                .then((order) => {
                  setPlaced(true);
                  toast.success(t("confirm.title"));
                  void navigate({
                    to: "/contact",
                    search: { order: order.no },
                  });
                })
                .catch((error: unknown) => {
                  // The product left the catalog: the cart is empty now, so show no message.
                  if (error instanceof ApiError && error.code === ITEM_UNAVAILABLE) {
                    toast.error(t("checkout.itemUnavailable"));
                    void navigate({ to: "/cart" });
                    return;
                  }
                  if (error instanceof ApiError && error.code === "unauthorized") {
                    toast.error(t("auth.otpTitle"));
                    app.signOut();
                    setStep(1);
                    return;
                  }
                  if (error instanceof ApiError && error.code === "invalid_coupon") {
                    toast.error(t("coupon.invalid"));
                    app.removeCoupon();
                    return;
                  }
                  toast.error(otpErrorMessage(error, t));
                })
                .finally(() => setPlacing(false));
            }}
            className="h-12 flex-1 rounded-2xl text-base font-extrabold"
          >
            {placing ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                {t("checkout.placing")}
              </>
            ) : (
              t("checkout.placeOrder")
            )}
          </Button>
        </div>

        {placing && (
          <div aria-live="polite" className="mt-2 grid gap-1.5">
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-2 w-2/3" />
          </div>
        )}

        {placed && (
          <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-success">
            <Check className="size-4" aria-hidden />
            {t("confirm.title")}
          </p>
        )}
      </section>
    </div>
  );
}
