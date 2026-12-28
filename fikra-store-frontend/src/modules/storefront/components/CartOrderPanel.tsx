import { useAppNavigate } from "@/shared/navigation";
import { api } from "@/shared/lib/api";
import { ArrowLeft, ChevronDown, Loader2, MessageCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { ApiError, ITEM_UNAVAILABLE, type ApiDeliveryCity } from "@/shared/lib/api";
import { currencySymbol, formatOrderMoney, waLink, type Currency } from "@/shared/lib/format";
import { USD_TO_SYP } from "@/shared/lib/store-config";
import { cn } from "@/shared/lib/utils";
import { Field, Money } from "@/shared/kit";
import { CouponBox } from "@/modules/storefront/components/CouponBox";
import { FittedPurchaseInvoice } from "@/modules/invoice/FittedPurchaseInvoice";
import { downloadInvoicePdf, storeInvoicePdf } from "@/modules/invoice/invoice-pdf";
import { invoiceLogoUrl, purchaseInvoiceModel } from "@/modules/invoice/purchase-invoice-model";
import { persistPlacedOrder } from "@/app/contexts/persistence";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/shared/ui/collapsible";
import {
  DELIVERY_CITIES,
  loadCartContact,
  saveCartContact,
  clearCartContact,
  type CartContact,
} from "@/shared/lib/cart-contact";
import { draftOrderFromCart } from "@/shared/lib/draft-order";
import { buildOrderWhatsAppMessage } from "@/shared/lib/order-whatsapp-message";
import { STORE } from "@/shared/lib/store-config";

type Errors = Partial<Record<"name" | "phone" | "city" | "address", string | undefined>>;

export function CartOrderPanel({
  onPlacingChange,
}: {
  onPlacingChange?: (placing: boolean) => void;
}) {
  const app = useApp();
  const { t } = app;
  const navigate = useAppNavigate();
  const marketerShopping = app.marketerSignedIn && app.marketerMe?.status === "active";
  const signedIn = (app.role === "customer" && app.customer !== null) || marketerShopping;
  const blocked = app.cartHasSoldOut || !app.canOrder;
  const [contact, setContact] = useState<CartContact>(() => loadCartContact());
  const [cities, setCities] = useState<ApiDeliveryCity[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [personalOpen, setPersonalOpen] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const checkoutCurrency = app.checkoutCurrency ?? app.currency;
  const checkoutRate = checkoutCurrency === "SYP" ? USD_TO_SYP : 1;
  const checkoutMoney = (usd: number) => formatOrderMoney(usd, checkoutCurrency, checkoutRate);

  const customerName = app.customer?.name ?? app.marketerMe?.fullName ?? "";
  const customerPhone = app.customer?.phone ?? app.marketerMe?.phone ?? "";
  const savedCity = app.addresses[0]?.city ?? "";
  const savedAddress = app.addresses[0]?.address ?? "";

  useEffect(() => {
    if (!app.hydrated) return;
    setContact((current) => {
      const next = { ...current };
      if (signedIn) {
        if (!next.name.trim() && customerName) next.name = customerName;
        if (!next.phone.trim() && customerPhone) next.phone = customerPhone;
        if (savedCity || savedAddress) {
          if (!next.city.trim() && savedCity) next.city = savedCity;
          if (!next.address.trim() && savedAddress) next.address = savedAddress;
        }
      }
      return next;
    });
  }, [app.hydrated, signedIn, customerName, customerPhone, savedCity, savedAddress]);

  useEffect(() => {
    saveCartContact(contact);
  }, [contact]);

  // Delivery cities and their fees come from the admin list.
  useEffect(() => {
    let alive = true;
    api
      .cities()
      .then((rows) => {
        if (alive) setCities(rows);
      })
      .catch(() => {
        /* keep the built-in list when the API is offline */
      });
    return () => {
      alive = false;
    };
  }, []);

  const cityOptions = useMemo(() => {
    const base =
      cities.length > 0
        ? cities.map((city) => ({ name: city.name, shippingUsd: city.shippingUsd }))
        : DELIVERY_CITIES.map((name) => ({ name, shippingUsd: 0 }));
    const current = contact.city.trim();
    if (current && !base.some((city) => city.name === current)) {
      return [{ name: current, shippingUsd: 0 }, ...base];
    }
    return base;
  }, [cities, contact.city]);
  const shippingUsd =
    cityOptions.find((city) => city.name === contact.city.trim())?.shippingUsd ?? 0;

  // Only the currencies the store enables are offered, plus the current choice.
  const currencyChoices = useMemo<Currency[]>(() => {
    const enabled: Currency[] =
      app.settings.enabledCurrencies.length > 0 ? app.settings.enabledCurrencies : ["USD", "SYP"];
    return enabled.includes(checkoutCurrency) ? enabled : [checkoutCurrency, ...enabled];
  }, [app.settings.enabledCurrencies, checkoutCurrency]);

  const [draftNo] = useState(() => String(Date.now()));
  const draft = useMemo(
    () => ({
      ...draftOrderFromCart(
        app.cartDetails,
        contact,
        marketerShopping ? null : app.coupon,
        marketerShopping ? 0 : app.couponDiscountUsd,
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
      draftNo,
      checkoutCurrency,
      checkoutRate,
      shippingUsd,
    ],
  );

  const patch = (partial: Partial<CartContact>) => {
    setContact((current) => ({ ...current, ...partial }));
  };

  const validate = () => {
    const next: Errors = {};
    if (!contact.name.trim()) next.name = t("checkout.requiredField");
    if (!/^\+?\d{8,15}$/.test(contact.phone.replace(/[\s-]/g, ""))) {
      next.phone = t("checkout.phoneInvalid");
    }
    if (!contact.city.trim()) next.city = t("checkout.requiredField");
    if (!contact.address.trim()) next.address = t("checkout.requiredField");
    setErrors(next);
    if (Object.keys(next).length > 0) setPersonalOpen(true);
    return Object.keys(next).length === 0;
  };

  const chooseCurrency = (currency: Currency) => {
    if (checkoutCurrency === currency) return;
    app.setCheckoutCurrency(currency);
    if (app.role === "customer") {
      void api.saveCustomerProfile({ displayCurrency: currency }).catch(() => {
        toast.error(t("common.error"));
      });
    }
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
        discountCode: marketerShopping ? undefined : app.coupon?.code,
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
      void navigate(`/account/orders/${encodeURIComponent(order.no)}?placed=1`);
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
    <aside className="rounded-3xl border bg-card p-5 sm:p-6 lg:sticky lg:top-24">
      <h2 className="text-lg font-extrabold">{t("cart.summaryTitle")}</h2>

      <Collapsible
        open={personalOpen}
        onOpenChange={setPersonalOpen}
        className="-mx-5 mt-4 overflow-hidden border-y bg-card sm:-mx-6"
      >
        <CollapsibleTrigger className="flex min-h-12 w-full items-center justify-between gap-2 px-5 py-3 text-start sm:px-6">
          <h3 className="text-sm font-black">{t("cart.personalTitle")}</h3>
          <ChevronDown
            className={cn("size-4 shrink-0 transition-transform", personalOpen && "rotate-180")}
            aria-hidden
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="grid gap-3 border-t px-5 pb-4 pt-3 sm:px-6">
          <Field label={t("cart.yourName")} htmlFor="cart-name" error={errors.name} required inline>
            <Input
              id="cart-name"
              value={contact.name}
              onChange={(event) => patch({ name: event.target.value })}
              className="h-11 min-w-0 flex-1 basis-0"
              autoComplete="name"
              placeholder={t("cart.namePlaceholder")}
            />
          </Field>
          <Field
            label={t("cart.yourPhone")}
            htmlFor="cart-phone"
            error={errors.phone}
            required
            inline
          >
            <Input
              id="cart-phone"
              value={contact.phone}
              onChange={(event) => patch({ phone: event.target.value })}
              inputMode="tel"
              className="ltr-iso h-11 min-w-0 flex-1 basis-0"
              autoComplete="tel"
              placeholder={t("cart.phonePlaceholder")}
            />
          </Field>
          <Field label={t("checkout.city")} htmlFor="cart-city" error={errors.city} required inline>
            <Select
              {...(contact.city ? { value: contact.city } : {})}
              onValueChange={(city) => patch({ city })}
            >
              <SelectTrigger id="cart-city" className="h-11 min-w-0 flex-1 basis-0">
                <SelectValue placeholder={t("cart.chooseCity")} />
              </SelectTrigger>
              <SelectContent>
                {cityOptions.map((city) => (
                  <SelectItem key={city.name} value={city.name}>
                    {city.shippingUsd > 0
                      ? `${city.name} — التوصيل ${checkoutMoney(city.shippingUsd)}`
                      : `${city.name} — التوصيل مجاني`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field
            label={t("cart.yourAddress")}
            htmlFor="cart-address"
            error={errors.address}
            required
          >
            <Textarea
              id="cart-address"
              value={contact.address}
              onChange={(event) => patch({ address: event.target.value })}
              rows={2}
              placeholder={t("cart.addressPlaceholder")}
              autoComplete="street-address"
            />
          </Field>
        </CollapsibleContent>
      </Collapsible>

      <div className="mt-4">
        <Field label={t("cart.chooseCurrency")} htmlFor="cart-currency" inline>
          <Select
            value={checkoutCurrency}
            onValueChange={(currency) => chooseCurrency(currency as Currency)}
          >
            <SelectTrigger id="cart-currency" className="h-11 min-w-0 flex-1 basis-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {currencyChoices.map((currency) => (
                <SelectItem key={currency} value={currency}>
                  {currencySymbol(currency)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="mt-4 grid gap-2.5 border-t pt-3">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">{t("cart.subtotal")}</span>
          <span className="font-bold">
            <Money usd={app.cartTotalUsd} currency={checkoutCurrency} rate={checkoutRate} />
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">
            {marketerShopping ? t("coupon.personalRow") : t("coupon.discountRow")}
          </span>
          <span
            className={cn(
              "font-bold",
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
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">{t("cart.shippingRow")}</span>
          <span className={cn("font-bold", shippingUsd > 0 && "text-foreground")}>
            {shippingUsd > 0 ? (
              <Money usd={shippingUsd} currency={checkoutCurrency} rate={checkoutRate} />
            ) : (
              <span className="text-muted-foreground">{t("cart.shippingFree")}</span>
            )}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 border-t pt-2.5">
          <span className="text-sm font-black">{t("common.total")}</span>
          <span className="text-lg font-black">
            <Money
              usd={app.cartGrandTotalUsd + shippingUsd}
              currency={checkoutCurrency}
              rate={checkoutRate}
            />
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-3">
        {marketerShopping ? null : <CouponBox />}
        {blocked && (
          <p role="alert" className="rounded-xl bg-danger-soft p-2.5 text-xs font-bold text-danger">
            {app.cartHasSoldOut ? t("checkout.blockedSoldOut") : t("checkout.paused")}
          </p>
        )}
        <Collapsible
          open={invoiceOpen}
          onOpenChange={setInvoiceOpen}
          className="-mx-5 overflow-hidden border-y bg-card sm:-mx-6"
        >
          <CollapsibleTrigger
            className="flex min-h-12 w-full items-center justify-between gap-2 px-5 py-3 text-start sm:px-6"
            aria-label={invoiceOpen ? t("cart.hideInvoice") : t("cart.downloadInvoice")}
          >
            <h3 className="text-sm font-black">{t("cart.invoiceTitle")}</h3>
            <ChevronDown
              className={cn("size-4 shrink-0 transition-transform", invoiceOpen && "rotate-180")}
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent
            id="cart-order-invoice"
            className="grid gap-3 border-t px-5 pb-4 pt-3 sm:px-6"
          >
            <FittedPurchaseInvoice model={invoiceModel(draft)} />
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full rounded-2xl text-sm font-bold"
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
          </CollapsibleContent>
        </Collapsible>
        <Button
          disabled={blocked || placing}
          className="h-12 w-full rounded-2xl text-base font-extrabold"
          onClick={() => void place()}
        >
          {placing ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t("checkout.placing")}
            </>
          ) : (
            <>
              <MessageCircle className="size-4" aria-hidden />
              {t("cart.whatsappOrder")}
            </>
          )}
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
        </Button>
        <Button
          variant="outline"
          className="h-11 w-full rounded-2xl text-sm font-bold"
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
