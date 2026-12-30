import { useAppNavigate } from "@/shared/navigation";
import { DeliveryAddressFields } from "@/modules/storefront/components/delivery-address-fields";
import { useDeliveryCities } from "@/modules/storefront/components/use-delivery-cities";
import { api } from "@/shared/lib/api";
import { ChevronDown, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { ApiError, ITEM_UNAVAILABLE } from "@/shared/lib/api";
import { formatOrderMoney, waLink } from "@/shared/lib/format";
import { useCheckoutCurrency } from "@/modules/storefront/components/use-checkout-currency";
import { cn } from "@/shared/lib/utils";
import { Field, Money } from "@/shared/kit";
import { CouponBox } from "@/modules/storefront/components/CouponBox";
import { FittedPurchaseInvoice } from "@/modules/invoice/FittedPurchaseInvoice";
import { downloadInvoicePdf, storeInvoicePdf } from "@/modules/invoice/invoice-pdf";
import { invoiceLogoUrl, purchaseInvoiceModel } from "@/modules/invoice/purchase-invoice-model";
import { persistPlacedOrder } from "@/app/contexts/persistence";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import {
  loadCartContact,
  saveCartContact,
  clearCartContact,
  type CartContact,
} from "@/shared/lib/cart-contact";
import { draftOrderFromCart } from "@/shared/lib/draft-order";
import { buildOrderWhatsAppMessage } from "@/shared/lib/order-whatsapp-message";
import { isValidIntlPhone, sanitizeIntlPhoneInput } from "@/shared/lib/phone";
import { STORE } from "@/shared/lib/store-config";
import { authTitleClass } from "@/modules/storefront/auth/auth-form";
import { SocialGlyph } from "@/modules/storefront/components/SocialIcons";

type Errors = Partial<Record<"name" | "phone" | "city" | "address", string | undefined>>;

function CartSection({
  title,
  open,
  onOpenChange,
  ariaLabel,
  expandHint,
  collapseHint,
  className,
  bleed,
  children,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ariaLabel?: string;
  expandHint: string;
  collapseHint: string;
  className?: string;
  bleed?: boolean;
  children: ReactNode;
}) {
  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className={cn("group/section rounded-xl border border-border bg-muted/30", className)}
    >
      <CollapsibleTrigger
        aria-label={ariaLabel}
        className="flex min-h-11 w-full items-center gap-2 px-2 py-2 text-start outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-[state=open]:border-b data-[state=open]:border-border"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{title}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {open ? collapseHint : expandHint}
          </span>
        </span>
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg border bg-card text-muted-foreground transition-[transform,colors] duration-200",
            open && "border-primary/40 text-primary",
          )}
          aria-hidden
        >
          <ChevronDown
            className={cn("size-4 transition-transform duration-200", open && "rotate-180")}
          />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent className={cn(bleed ? "px-0 pb-2 pt-1.5" : "px-2 pb-2 pt-1.5")}>
        <div className={cn("grid gap-2.5", bleed && "px-0")}>{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function CartOrderPanel({
  onPlacingChange,
}: {
  onPlacingChange?: (placing: boolean) => void;
}) {
  const app = useApp();
  const { t } = app;
  const navigate = useAppNavigate();
  const marketerShopping = app.marketerSignedIn && app.marketerMe?.status === "active";
  const couponBlocked =
    app.marketerSignedIn || app.customerTier === "half" || app.customerTier === "wholesale";
  const signedIn = (app.role === "customer" && app.customer !== null) || marketerShopping;
  const blocked = app.cartHasSoldOut || !app.canOrder;
  const [contact, setContact] = useState<CartContact>(() => loadCartContact());
  const [errors, setErrors] = useState<Errors>({});
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [personalOpen, setPersonalOpen] = useState(true);
  const [summaryOpen, setSummaryOpen] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const { checkoutCurrency, checkoutRate } = useCheckoutCurrency();
  const checkoutMoney = (usd: number) => formatOrderMoney(usd, checkoutCurrency, checkoutRate);

  const customerName = app.customer?.name ?? app.marketerMe?.fullName ?? "";
  const customerPhone = app.customer?.phone ?? app.marketerMe?.phone ?? "";
  const savedCity = app.addresses[0]?.city ?? "";
  const savedAddress = app.addresses[0]?.address ?? "";

  const phoneLocked = signedIn;

  useEffect(() => {
    if (!app.hydrated || !signedIn || !customerPhone) return;
    setContact((current) => ({ ...current, phone: customerPhone }));
  }, [app.hydrated, signedIn, customerPhone]);

  useEffect(() => {
    if (!app.hydrated || app.role !== "customer" || !customerName) return;
    setContact((current) => ({ ...current, name: customerName }));
  }, [app.hydrated, app.role, customerName]);

  useEffect(() => {
    if (!app.hydrated || !signedIn) return;
    setContact((current) => ({
      ...current,
      ...(savedCity ? { city: savedCity } : {}),
      ...(savedAddress ? { address: savedAddress } : {}),
    }));
  }, [app.hydrated, signedIn, savedCity, savedAddress]);

  useEffect(() => {
    saveCartContact(contact);
  }, [contact]);

  const { shippingUsd } = useDeliveryCities(contact.city);

  const [draftNo] = useState(() => String(Date.now()));
  const draft = useMemo(
    () => ({
      ...draftOrderFromCart(
        app.cartDetails,
        contact,
        couponBlocked ? null : app.coupon,
        couponBlocked && !marketerShopping ? 0 : app.couponDiscountUsd,
        checkoutCurrency,
        checkoutRate,
        shippingUsd,
      ),
      ...(marketerShopping && app.couponDiscountUsd > 0
        ? {
            personalDiscountUsd: app.couponDiscountUsd,
            personalDiscountPct: app.marketerMe?.personalDiscountPct ?? 0,
          }
        : {}),
      no: draftNo,
    }),
    [
      app.cartDetails,
      contact,
      app.coupon,
      app.couponDiscountUsd,
      app.marketerMe,
      marketerShopping,
      couponBlocked,
      draftNo,
      checkoutCurrency,
      checkoutRate,
      shippingUsd,
    ],
  );

  const patch = (partial: Partial<CartContact>) => {
    if (phoneLocked && partial.phone !== undefined) return;
    setContact((current) => {
      const next = { ...current, ...partial };
      if (signedIn && (partial.city !== undefined || partial.address !== undefined)) {
        app.setDeliveryAddress({ city: next.city, address: next.address });
      }
      return next;
    });
  };

  const saveCustomerName = () => {
    if (app.role !== "customer" || !app.customer) return;
    const trimmed = contact.name.trim();
    if (!trimmed || trimmed === app.customer.name) return;
    void api
      .saveCustomerProfile({ fullName: trimmed })
      .then((user) => {
        app.applyCustomerProfile(user);
        toast.success(t("common.done"));
      })
      .catch(() => toast.error(t("common.error")));
  };

  const validate = () => {
    const next: Errors = {};
    if (!contact.name.trim()) next.name = t("checkout.requiredField");
    if (!isValidIntlPhone(contact.phone)) {
      next.phone = t("checkout.phoneInvalid");
    }
    if (!contact.city.trim()) next.city = t("checkout.requiredField");
    if (!contact.address.trim()) next.address = t("checkout.requiredField");
    setErrors(next);
    if (Object.keys(next).length > 0) setPersonalOpen(true);
    return Object.keys(next).length === 0;
  };

  const invoiceModel = (order: typeof draft) =>
    purchaseInvoiceModel(
      order,
      app.products,
      checkoutMoney,
      (iso) => app.date(iso),
      app.settings.storeName,
      invoiceLogoUrl(app.settings.logo),
      checkoutCurrency,
    );

  const place = async () => {
    if (blocked) return;
    if (!validate()) {
      toast.error(t("checkout.contactRequired"));
      return;
    }
    if (!signedIn) {
      toast.error(t("checkout.loginRequired"));
      void navigate("/login?redirect=/cart");
      return;
    }
    setPlacing(true);
    onPlacingChange?.(true);
    try {
      const order = await app.placeOrder({
        name: contact.name.trim(),
        phone: contact.phone,
        city: contact.city.trim(),
        address: contact.address.trim(),
        note: "",
        discountCode: couponBlocked ? undefined : app.coupon?.code,
        expectedTotal: app.cartGrandTotalUsd + shippingUsd,
        currency: checkoutCurrency,
      });
      clearCartContact();
      let placed = order;
      try {
        placed = await storeInvoicePdf(
          order,
          purchaseInvoiceModel(
            order,
            app.products,
            (usd) => formatOrderMoney(usd, order.paymentCurrency, order.paymentRate),
            (iso) => app.date(iso),
            app.settings.storeName,
            invoiceLogoUrl(app.settings.logo),
            order.paymentCurrency,
          ),
        );
        persistPlacedOrder(placed);
      } catch {
        toast.error(t("common.error"));
      }
      const message = buildOrderWhatsAppMessage(placed, (usd) =>
        formatOrderMoney(usd, placed.paymentCurrency, placed.paymentRate),
      );
      const url = waLink(message, app.settings.whatsapp || STORE.whatsapp);
      const opened = window.open(url, "_blank");
      if (!opened) window.location.href = url;
      toast.success(t("confirm.title"));
      void navigate(`/account/orders/${encodeURIComponent(order.no)}`);
    } catch (error: unknown) {
      if (error instanceof ApiError && error.code === ITEM_UNAVAILABLE) {
        toast.error(t("checkout.itemUnavailable"));
        return;
      }
      if (error instanceof ApiError && error.code === "unauthorized") {
        toast.error(t("checkout.loginRequired"));
        app.signOut();
        void navigate("/login?redirect=/cart");
        return;
      }
      if (
        error instanceof ApiError &&
        (error.code === "invalid_coupon" ||
          error.code === "coupon_inactive" ||
          error.code === "coupon_expired" ||
          error.code === "coupon_not_started")
      ) {
        toast.error(
          error.code === "coupon_inactive"
            ? t("coupon.inactive")
            : error.code === "coupon_expired"
              ? t("coupon.expired")
              : error.code === "coupon_not_started"
                ? t("coupon.notStarted")
                : t("coupon.invalid"),
        );
        app.removeCoupon();
        return;
      }
      toast.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setPlacing(false);
      onPlacingChange?.(false);
    }
  };

  return (
    <aside className="rounded-2xl border bg-card px-2 pb-2 pt-5 sm:px-2 sm:pb-4 sm:pt-6 lg:sticky lg:top-20">
      <h2 className={cn(authTitleClass, "pb-2")}>{t("cart.summaryTitle")}</h2>

      <CartSection
        title={t("cart.personalTitle")}
        open={personalOpen}
        onOpenChange={setPersonalOpen}
        expandHint={t("cart.sectionExpandHint")}
        collapseHint={t("cart.sectionCollapseHint")}
        className="mt-3"
      >
        <Field label={t("cart.yourName")} htmlFor="cart-name" error={errors.name} required inline>
          <Input
            id="cart-name"
            value={contact.name}
            onChange={(event) => patch({ name: event.target.value })}
            onBlur={() => saveCustomerName()}
            className="h-11 min-w-0 flex-1 basis-0"
            autoComplete="name"
            placeholder={t("cart.namePlaceholder")}
          />
        </Field>
        <Field
          label={t("cart.yourPhone")}
          htmlFor="cart-phone"
          error={errors.phone}
          hint={phoneLocked ? t("cart.phoneEditInProfile") : undefined}
          required
          inline
        >
          <Input
            id="cart-phone"
            value={contact.phone}
            onChange={(event) => patch({ phone: sanitizeIntlPhoneInput(event.target.value) })}
            readOnly={phoneLocked}
            disabled={phoneLocked}
            inputMode="tel"
            className="ltr-iso h-11 min-w-0 flex-1 basis-0"
            autoComplete="tel"
            placeholder={t("cart.phonePlaceholder")}
          />
        </Field>
        <DeliveryAddressFields
          idPrefix="cart"
          city={contact.city}
          address={contact.address}
          onCityChange={(city) => patch({ city })}
          onAddressChange={(address) => patch({ address })}
          errors={{ city: errors.city, address: errors.address }}
          addressInline
          formatShipping={(usd, option) =>
            `${option.name} — ${
              usd > 0 ? `${t("cart.shippingRow")} ${checkoutMoney(usd)}` : t("cart.shippingFree")
            }`
          }
          formatShippingTrigger={(usd, option) =>
            `${option.name} — ${usd > 0 ? checkoutMoney(usd) : t("cart.shippingFree")}`
          }
        />
      </CartSection>

      <CartSection
        title={t("cart.totalsSectionTitle")}
        open={summaryOpen}
        onOpenChange={setSummaryOpen}
        expandHint={t("cart.sectionExpandHint")}
        collapseHint={t("cart.sectionCollapseHint")}
        className="mt-2"
      >
        {couponBlocked ? null : <CouponBox />}
        <div className={cn("grid gap-2", !couponBlocked && "border-t border-border pt-2")}>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{t("cart.subtotal")}</span>
            <span className="font-bold tabular-nums">
              <Money usd={app.cartTotalUsd} currency={checkoutCurrency} rate={checkoutRate} />
            </span>
          </div>
          {couponBlocked && !marketerShopping ? null : (
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">
                {marketerShopping ? t("coupon.personalRow") : t("coupon.discountRow")}
              </span>
              <span
                className={cn(
                  "font-bold tabular-nums",
                  app.couponDiscountUsd > 0 && (marketerShopping || app.coupon) && "text-success",
                )}
              >
                {app.couponDiscountUsd > 0 && (marketerShopping || app.coupon) ? (
                  <Money
                    usd={app.couponDiscountUsd}
                    minus
                    currency={checkoutCurrency}
                    rate={checkoutRate}
                  />
                ) : (
                  <Money usd={0} currency={checkoutCurrency} rate={checkoutRate} />
                )}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{t("cart.shippingRow")}</span>
            <span className={cn("font-bold tabular-nums", shippingUsd > 0 && "text-foreground")}>
              {shippingUsd > 0 ? (
                <Money usd={shippingUsd} currency={checkoutCurrency} rate={checkoutRate} />
              ) : (
                <span className="text-muted-foreground">{t("cart.shippingFree")}</span>
              )}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
            <span className="text-sm font-semibold">{t("common.total")}</span>
            <span className="text-base font-semibold tabular-nums sm:text-lg">
              <Money
                usd={app.cartGrandTotalUsd + shippingUsd}
                currency={checkoutCurrency}
                rate={checkoutRate}
              />
            </span>
          </div>
        </div>
      </CartSection>

      <div className="mt-3 grid gap-2.5">
        {blocked && (
          <p role="alert" className="rounded-xl bg-danger-soft p-2.5 text-xs font-bold text-danger">
            {app.cartHasSoldOut ? t("checkout.blockedSoldOut") : t("checkout.paused")}
          </p>
        )}
        <CartSection
          title={t("cart.invoiceTitle")}
          open={invoiceOpen}
          onOpenChange={setInvoiceOpen}
          expandHint={t("cart.sectionExpandHint")}
          collapseHint={t("cart.sectionCollapseHint")}
          ariaLabel={invoiceOpen ? t("cart.hideInvoice") : t("cart.downloadInvoice")}
          bleed
        >
          <FittedPurchaseInvoice model={invoiceModel(draft)} frameless />
          <div className="px-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full rounded-xl text-sm font-semibold"
              disabled={pdfBusy}
              onClick={() => {
                setPdfBusy(true);
                void downloadInvoicePdf(invoiceModel(draft))
                  .catch(() => toast.error(t("common.error")))
                  .finally(() => setPdfBusy(false));
              }}
            >
              {pdfBusy ? t("invoice.buildingPdf") : t("invoice.downloadPdf")}
            </Button>
          </div>
        </CartSection>
        <Button
          disabled={blocked || placing}
          className="h-11 w-full gap-2.5 rounded-xl text-sm font-semibold sm:h-12 sm:text-base"
          aria-label={placing ? undefined : t("cart.whatsappOrderAria")}
          onClick={() => void place()}
        >
          {placing ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t("checkout.placing")}
            </>
          ) : (
            <>
              <span>{t("cart.whatsappOrder")}</span>
              <SocialGlyph channel="whatsapp" className="size-6" />
            </>
          )}
        </Button>
        <Button
          variant="outline"
          className="h-11 w-full rounded-xl text-sm font-semibold"
          onClick={() => void navigate("/shop")}
        >
          {t("cart.continue")}
        </Button>
        <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
          {t("cart.deliveryNote")}
        </p>
      </div>
    </aside>
  );
}
