import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Heart,
  Menu,
  MessageCircle,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  Store,
  User,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { SocialGlyph } from "./SocialIcons";
import { SocialLinks } from "./SocialBar";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { STORE } from "@/shared/lib/store-config";
import { waLink } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { mediaUrl } from "@/shared/lib/api";
import { cartLineKey } from "@/app/contexts/model";
import { QtyStepper } from "@/shared/kit";
import { ProductArt } from "./ProductArt";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/shared/ui/sheet";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { CouponBox } from "./CouponBox";

/** The store logo. One file in `public/` so the header, the admin pages and the
 * invoice all show the same brand. */
export const LOGO_SRC = "/logo.png";
export const LOGO_LIGHT_SRC = "/logo-light.png";
export const LOGO_DARK_SRC = "/logo-dark.png";

/** Dark tile behind the logo, so the lime bag reads the same on light and dark
 * pages. `--ink` is the store's near-black green and never follows the palette. */
export const LOGO_TILE = "bg-logo-tile shadow-card ring-1 ring-black/10 dark:ring-white/20";

export function BrandMark({
  className = "size-9",
  header = false,
  onLight = false,
  palette,
  mode,
}: {
  className?: string;
  header?: boolean;
  onLight?: boolean;
  palette?: string;
  mode?: string;
}) {
  const app = useApp();
  const resolvedPalette = palette ?? app.theme.palette;
  const resolvedMode = mode ?? app.theme.mode;
  const isBrand = resolvedPalette === "brand";
  const darkMode = resolvedMode === "dark";
  let src = LOGO_SRC;
  if (isBrand) {
    if (header) src = darkMode ? LOGO_LIGHT_SRC : LOGO_DARK_SRC;
    else if (onLight) src = LOGO_LIGHT_SRC;
    else src = darkMode ? LOGO_DARK_SRC : LOGO_LIGHT_SRC;
  }
  if (isBrand) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden
        className={cn("shrink-0 object-contain", className)}
        style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
      />
    );
  }
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-[30%]",
        LOGO_TILE,
        className,
      )}
    >
      <img
        src={src}
        alt=""
        aria-hidden
        className="size-[78%] object-contain"
        style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
      />
    </span>
  );
}

export function Logo({ compact, header }: { compact?: boolean; header?: boolean }) {
  const app = useApp();
  const lang = app.lang;
  const isBrand = app.theme.palette === "brand";
  const darkMode = app.theme.mode === "dark";
  // Header sits on an inverted surface for the brand theme, so its logo flips.
  const brandSrc = isBrand
    ? header
      ? darkMode
        ? LOGO_LIGHT_SRC
        : LOGO_DARK_SRC
      : LOGO_DARK_SRC
    : LOGO_SRC;
  const src = app.settings.logo || brandSrc;
  return (
    <Link
      to="/"
      className="flex items-center gap-2.5 rounded-xl"
      aria-label={app.settings.storeName}
    >
      {isBrand ? (
        <img
          src={src}
          alt={app.settings.storeName}
          className="size-11 shrink-0 object-contain"
          style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
        />
      ) : header ? (
        <img
          src={src}
          alt={app.settings.storeName}
          className="size-11 shrink-0 object-contain"
          style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
        />
      ) : (
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center overflow-hidden rounded-[30%]",
            LOGO_TILE,
          )}
        >
          <img
            src={src}
            alt={app.settings.storeName}
            className="size-[78%] object-contain"
            style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
          />
        </span>
      )}
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block max-w-24 truncate text-base font-black tracking-tight sm:max-w-32 lg:max-w-none">
            {app.settings.storeName}
          </span>
        </span>
      )}
    </Link>
  );
}

/* ------------------------------------------------------------------ search */
function SearchField({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const app = useApp();
  const [value, setValue] = useState("");
  const navigate = useNavigate();
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        const q = value.trim();
        if (!q) return;
        void navigate({ to: "/search", search: { q } });
        onDone?.();
      }}
      className="relative w-full"
    >
      <label className="sr-only" htmlFor="store-search">
        {app.t("common.search")}
      </label>
      <Search
        className="pointer-events-none absolute inset-s-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        id="store-search"
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={app.t("store.searchPlaceholder")}
        className="h-10 w-full rounded-xl border border-transparent bg-surface-muted ps-10 pe-3 text-sm outline-none placeholder:text-muted-foreground transition focus:border-ring/40 focus:bg-surface focus-visible:ring-2 focus-visible:ring-ring/25"
      />
    </form>
  );
}

/* ------------------------------------------------------------------ header */
function CurrencySwitch() {
  const app = useApp();
  if (app.settings.enabledCurrencies.length < 2) return null;
  return (
    <div
      className="inline-flex items-center rounded-xl border bg-surface p-0.5"
      role="group"
      aria-label={app.t("common.currency")}
    >
      {app.settings.enabledCurrencies.map((currency) => (
        <button
          key={currency}
          type="button"
          onClick={() => app.setCurrency(currency)}
          aria-pressed={app.currency === currency}
          className={cn(
            "min-h-8 rounded-lg px-2 text-[11px] font-black transition",
            app.currency === currency
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted",
          )}
        >
          {currency}
        </button>
      ))}
    </div>
  );
}

const iconBtn =
  "relative grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground";

const navBase =
  "inline-flex h-10 shrink-0 items-center justify-center rounded-xl px-2.5 text-[13px] font-bold transition-colors lg:px-3.5 lg:text-sm";
const navIdle = "text-muted-foreground hover:bg-muted hover:text-foreground";
const navActive = "bg-primary text-primary-foreground shadow-card";

function useActiveNav() {
  const location = useLocation();
  const params = new URLSearchParams(location.searchStr.replace(/^\?/, ""));
  const onShop = location.pathname === "/shop";
  const offers = onShop && (params.get("offers") === "true" || params.get("offers") === "1");
  return {
    home: location.pathname === "/",
    shopAll: onShop && !offers,
    categories: location.pathname === "/categories",
    offers,
  };
}

const menuTabBase =
  "flex items-center justify-between rounded-xl px-3 py-2.5 font-bold transition-colors";
const menuTabClass = (isActive: boolean) =>
  cn(menuTabBase, isActive ? navActive : "hover:bg-muted");

/** Customer-facing light/dark switch — it drives the same theme the admin area uses. */
function ModeToggle({ className }: { className?: string }) {
  const app = useApp();
  const dark = app.theme.mode === "dark";
  const label = dark ? app.t("common.lightMode") : app.t("common.darkMode");
  return (
    <button
      type="button"
      onClick={app.toggleMode}
      aria-pressed={dark}
      aria-label={label}
      title={label}
      className={cn(iconBtn, className)}
    >
      {dark ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
    </button>
  );
}

function HeaderActions({
  onCart,
  onOpenSearch,
  searchOpen,
}: {
  onCart: () => void;
  onOpenSearch: () => void;
  searchOpen: boolean;
}) {
  const app = useApp();
  const { t } = app;
  return (
    <div className="ms-auto flex shrink-0 items-center gap-1">
      <button
        type="button"
        className={cn(iconBtn, "lg:hidden")}
        aria-label={t("common.search")}
        aria-expanded={searchOpen}
        onClick={onOpenSearch}
      >
        <Search className="size-5" aria-hidden />
      </button>
      <ModeToggle className="max-[420px]:hidden" />
      <div className="hidden xl:block">
        <CurrencySwitch />
      </div>
      <Link
        to="/favorites"
        className={cn(iconBtn, "max-sm:hidden")}
        aria-label={`${t("store.favorites")} (${app.favorites.length})`}
      >
        <Heart className="size-5" aria-hidden />
        {app.favorites.length > 0 && (
          <span className="ltr-iso absolute -inset-e-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-black text-ink-foreground">
            {app.favorites.length}
          </span>
        )}
      </Link>
      <Link
        to="/account"
        search={{ tab: "profile" }}
        className={cn(iconBtn, "max-md:hidden")}
        aria-label={t("store.account")}
      >
        <User className="size-5" aria-hidden />
      </Link>
      <button
        type="button"
        onClick={onCart}
        className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary-hover"
        aria-label={`${t("store.cart")} (${app.cartCount})`}
      >
        <ShoppingBag className="size-5" aria-hidden />
        {app.cartCount > 0 && (
          <span className="ltr-iso absolute -inset-e-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-black text-ink-foreground">
            {app.cartCount}
          </span>
        )}
      </button>
    </div>
  );
}

function Header({ onCart, onMenu }: { onCart: () => void; onMenu: () => void }) {
  const app = useApp();
  const { t } = app;
  const isBrand = app.theme.palette === "brand";
  const darkMode = app.theme.mode === "dark";
  const headerClass = isBrand
    ? darkMode
      ? "sticky top-0 z-40 border-b bg-[#F7F7F3] backdrop-blur-xl text-[#1E1E1C]"
      : "sticky top-0 z-40 border-b bg-[#1E1E1C] backdrop-blur-xl text-white"
    : "sticky top-0 z-40 border-b bg-background/85 backdrop-blur-xl";
  const headerStyle = isBrand
    ? darkMode
      ? ({
          "--muted-foreground": "rgba(30,30,28,0.65)",
          "--foreground": "#1E1E1C",
          "--border": "rgba(0,0,0,0.12)",
          "--muted": "rgba(0,0,0,0.06)",
          "--surface": "rgba(255,255,255,0.9)",
          "--surface-muted": "rgba(0,0,0,0.05)",
          "--input": "rgba(0,0,0,0.08)",
          "--card": "rgba(255,255,255,0.9)",
        } as React.CSSProperties)
      : ({
          "--muted-foreground": "rgba(255,255,255,0.72)",
          "--foreground": "#FFFFFF",
          "--border": "rgba(255,255,255,0.12)",
          "--muted": "rgba(255,255,255,0.10)",
          "--surface": "rgba(255,255,255,0.08)",
          "--surface-muted": "rgba(255,255,255,0.12)",
          "--input": "rgba(255,255,255,0.15)",
          "--card": "rgba(255,255,255,0.08)",
        } as React.CSSProperties)
    : undefined;
  const [searchOpen, setSearchOpen] = useState(false);
  const active = useActiveNav();
  const tabClass = (isActive: boolean) => cn(navBase, isActive ? navActive : navIdle);

  return (
    <header data-chrome className={headerClass} style={headerStyle}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1.5 px-3 sm:gap-2 sm:px-4 md:h-18.5 lg:gap-3">
        <button
          type="button"
          className={cn(iconBtn, "md:hidden")}
          aria-label={t("store.menu")}
          onClick={onMenu}
        >
          <Menu className="size-5" aria-hidden />
        </button>
        <Logo header />
        <nav
          aria-label={t("store.menu")}
          className="hidden min-w-0 items-center gap-1 md:flex lg:gap-1.5"
        >
          <Link
            to="/"
            className={tabClass(active.home)}
            aria-current={active.home ? "page" : undefined}
          >
            {t("store.tabHome")}
          </Link>
          <Link
            to="/shop"
            activeOptions={{ exact: true, includeSearch: true }}
            className={tabClass(active.shopAll)}
            aria-current={active.shopAll ? "page" : undefined}
          >
            {t("store.shopAll")}
          </Link>
          <Link
            to="/categories"
            className={tabClass(active.categories)}
            aria-current={active.categories ? "page" : undefined}
          >
            {t("store.categories")}
          </Link>
          <Link
            to="/shop"
            search={{ offers: true }}
            className={tabClass(active.offers)}
            aria-current={active.offers ? "page" : undefined}
          >
            {t("store.offers")}
          </Link>
        </nav>
        <div className="ms-auto hidden min-w-0 max-w-md flex-1 lg:block">
          <SearchField />
        </div>
        <HeaderActions
          onCart={onCart}
          onOpenSearch={() => setSearchOpen((value) => !value)}
          searchOpen={searchOpen}
        />
      </div>

      {searchOpen && (
        <div className="border-t px-3 py-2 lg:hidden">
          <SearchField autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}
    </header>
  );
}

/* ------------------------------------------------------------------ cart */
export function CartContents({
  onNavigate,
  inDrawer,
}: {
  onNavigate?: () => void;
  inDrawer?: boolean;
}) {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
  const blocked = app.cartHasSoldOut || !app.canOrder;

  if (app.cartDetails.length === 0) {
    return (
      <div className="grid gap-4 py-10 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-surface-muted">
          <ShoppingBag className="size-6 text-muted-foreground" aria-hidden />
        </span>
        <p className="font-extrabold">{t("cart.emptyTitle")}</p>
        <p className="mx-auto max-w-xs text-sm text-muted-foreground">{t("cart.emptyBody")}</p>
        <Button
          onClick={() => {
            onNavigate?.();
            void navigate({ to: "/shop" });
          }}
        >
          {t("cart.continue")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ul className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto pe-1">
        {app.cartDetails.map(({ product, color, colorId, qty, lineUsd }) => (
          <li
            key={cartLineKey({ productId: product.id, colorId })}
            className="flex gap-3 rounded-2xl border bg-surface p-2.5"
          >
            <Link
              to="/product/$"
              params={{ _splat: product.slug }}
              onClick={onNavigate}
              className="size-20 shrink-0 overflow-hidden rounded-xl"
            >
              {color?.image ? (
                <img
                  src={mediaUrl(color.image)}
                  alt={product.name.ar}
                  loading="lazy"
                  className="size-full object-cover"
                />
              ) : (
                <ProductArt
                  product={product}
                  className="size-full rounded-none"
                  iconClass="size-7"
                />
              )}
            </Link>
            <div className="grid min-w-0 flex-1 gap-1">
              <div className="flex items-start justify-between gap-2">
                <Link
                  to="/product/$"
                  params={{ _splat: product.slug }}
                  onClick={onNavigate}
                  className="line-clamp-2 text-sm font-bold leading-snug hover:underline"
                >
                  {product.name.ar}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    const removed = { productId: product.id, colorId, qty };
                    app.removeLine(product.id, colorId);
                    toast.success(t("cart.removed"), {
                      description: product.name.ar,
                      action: {
                        label: t("common.undo"),
                        onClick: () =>
                          app.addToCart(removed.productId, removed.qty, removed.colorId),
                      },
                    });
                  }}
                  aria-label={`${t("common.remove")} ${product.name.ar}`}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              {color && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-bold">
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
                  {color.name}
                </span>
              )}
              <p className="ltr-iso text-xs text-muted-foreground">{app.money(lineUsd / qty)}</p>
              {product.availability === "soldout" && (
                <p className="text-xs font-bold text-danger">{t("cart.soldOutLine")}</p>
              )}
              <div className="mt-1 flex items-center justify-between gap-2">
                <QtyStepper
                  compact
                  value={qty}
                  onChange={(next) => app.setQty(product.id, next, colorId)}
                />
                <span className="ltr-iso text-sm font-extrabold">{app.money(lineUsd)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-3 grid gap-3 border-t pt-3">
        {inDrawer && (
          <label className="grid gap-1 text-xs font-bold">
            {t("cart.orderNote")}
            <Textarea
              value={app.cartNote}
              onChange={(event) => app.setCartNote(event.target.value)}
              placeholder={t("cart.notePlaceholder")}
              rows={2}
              className="text-sm"
            />
          </label>
        )}
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between text-sm font-bold">
            <span>{t("cart.subtotal")}</span>
            <span className="ltr-iso">{app.money(app.cartTotalUsd)}</span>
          </div>
          <div className="flex items-center justify-between text-sm font-bold">
            <span>{t("coupon.discountRow")}</span>
            <span
              className={cn("ltr-iso", app.coupon && app.couponDiscountUsd > 0 && "text-success")}
            >
              {app.coupon && app.couponDiscountUsd > 0
                ? `−${app.money(app.couponDiscountUsd)}`
                : app.money(0)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t pt-1.5 text-sm font-black">
            <span>{t("common.total")}</span>
            <span className="ltr-iso text-lg font-black">{app.money(app.cartGrandTotalUsd)}</span>
          </div>
        </div>
        <CouponBox />
        <p className="rounded-xl bg-surface-muted p-2.5 text-xs text-muted-foreground">
          {t("cart.deliveryNote")}
        </p>
        {blocked && (
          <p role="alert" className="rounded-xl bg-danger-soft p-2.5 text-xs font-bold text-danger">
            {app.cartHasSoldOut ? t("checkout.blockedSoldOut") : t("checkout.paused")}
          </p>
        )}
        <Button
          disabled={blocked}
          className="h-12 w-full rounded-2xl text-base font-extrabold"
          onClick={() => {
            onNavigate?.();
            void navigate({ to: "/checkout" });
          }}
        >
          {t("cart.checkout")}
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
        </Button>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            void navigate({ to: "/cart" });
          }}
          className="min-h-9 text-xs font-bold text-muted-foreground underline-offset-4 hover:underline"
        >
          {t("cart.view")}
        </button>
      </div>
    </div>
  );
}

function CartDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const app = useApp();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={app.isRtl ? "left" : "right"} className="flex w-full max-w-md flex-col">
        <SheetHeader>
          <SheetTitle>{app.t("cart.title")}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 px-4 pb-4">
          <CartContents onNavigate={() => onOpenChange(false)} inDrawer />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ mobile menu */
function MenuDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const app = useApp();
  const { t } = app;
  const active = useActiveNav();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={app.isRtl ? "right" : "left"}
        className="w-[86%] max-w-xs overflow-y-auto"
      >
        <SheetHeader>
          <SheetTitle>{t("store.menu")}</SheetTitle>
        </SheetHeader>
        <div className="grid gap-1 px-4 pb-6">
          <div className="mb-2">
            <SearchField onDone={() => onOpenChange(false)} />
          </div>
          <Link
            to="/"
            onClick={() => onOpenChange(false)}
            className={menuTabClass(active.home)}
            aria-current={active.home ? "page" : undefined}
          >
            {t("store.tabHome")}
          </Link>
          <Link
            to="/shop"
            onClick={() => onOpenChange(false)}
            className={menuTabClass(active.shopAll)}
            aria-current={active.shopAll ? "page" : undefined}
          >
            {t("store.shopAll")}
          </Link>
          <Link
            to="/categories"
            onClick={() => onOpenChange(false)}
            className={menuTabClass(active.categories)}
            aria-current={active.categories ? "page" : undefined}
          >
            {t("store.categories")}
          </Link>
          <Link
            to="/shop"
            search={{ offers: true }}
            onClick={() => onOpenChange(false)}
            className={menuTabClass(active.offers)}
            aria-current={active.offers ? "page" : undefined}
          >
            {t("store.offers")}
          </Link>

          <p className="px-2 pt-3 text-xs font-black uppercase tracking-wide text-muted-foreground">
            {t("store.account")}
          </p>
          <Link
            to="/favorites"
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
          >
            {t("store.favorites")}
          </Link>
          <Link
            to="/account"
            search={{ tab: "profile" }}
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
          >
            {t("store.account")}
          </Link>
          <p className="px-2 pt-3 text-xs font-black uppercase tracking-wide text-muted-foreground">
            {t("store.support")}
          </p>
          <Link
            to="/about"
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
          >
            {t("content.aboutTitle")}
          </Link>
          <Link
            to="/contact"
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
          >
            {t("content.contactTitle")}
          </Link>
          <div className="mt-3 flex items-center gap-2">
            <ModeToggle />
            <CurrencySwitch />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ footer */
function Footer() {
  const app = useApp();
  const { t } = app;
  const year = new Date().getFullYear();
  return (
    <footer
      data-chrome
      className="mt-16 bg-ink text-ink-foreground dark:bg-card dark:text-foreground"
    >
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid gap-3">
          <Logo />
          <p className="max-w-xs text-sm opacity-80">{STORE.tagline.ar}</p>
          <div className="mt-1 text-ink-foreground dark:text-foreground">
            <SocialLinks variant="footer" />
          </div>
        </div>

        <nav aria-label={t("store.quickLinks")} className="grid content-start gap-2 text-sm">
          <p className="font-extrabold">{t("store.quickLinks")}</p>
          <Link to="/shop" className="opacity-80 hover:opacity-100">
            {t("store.shopAll")}
          </Link>
          <Link to="/shop" search={{ offers: true }} className="opacity-80 hover:opacity-100">
            {t("store.offers")}
          </Link>
          <Link to="/favorites" className="opacity-80 hover:opacity-100">
            {t("store.favorites")}
          </Link>
          <Link to="/account" search={{ tab: "orders" }} className="opacity-80 hover:opacity-100">
            {t("account.orders")}
          </Link>
          <Link to="/about" className="opacity-80 hover:opacity-100">
            {t("content.aboutTitle")}
          </Link>
          <Link to="/marketer" className="opacity-80 hover:opacity-100">
            {t("footer.joinMarketer")}
          </Link>
          <Link to="/merchant" className="opacity-80 hover:opacity-100">
            {t("footer.joinMerchant")}
          </Link>
        </nav>

        <div className="grid content-start gap-2 text-sm">
          <p className="font-extrabold">{t("footer.locationHours")}</p>
          <p className="opacity-80">
            {t("content.address")}:{" "}
            <a
              href={STORE.location.mapUrl}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-current/30 underline-offset-4 hover:opacity-100 hover:decoration-current"
            >
              {app.settings.address}
            </a>
          </p>
          <p className="opacity-80">
            {t("store.hours")}: {app.settings.hours}
          </p>
        </div>

        <div className="grid content-start gap-2 text-sm">
          <p className="font-extrabold">{t("store.support")}</p>
          <Link to="/contact" className="opacity-80 hover:opacity-100">
            {t("content.contactTitle")}
          </Link>
          <Link to="/terms" className="opacity-80 hover:opacity-100">
            {t("content.termsTitle")}
          </Link>
          <Link to="/privacy" className="opacity-80 hover:opacity-100">
            {t("content.privacyTitle")}
          </Link>
          <p className="mt-2 rounded-xl border border-current/20 p-3 text-xs opacity-80">
            {t("store.footerNote")}
          </p>
        </div>
      </div>
      <div className="border-t border-current/15 px-4 py-4 text-center text-xs opacity-70">
        © {year} {app.settings.storeName}
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ unavailable */
export function StoreUnavailable() {
  const app = useApp();
  const { t } = app;
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="grid size-16 place-items-center rounded-3xl bg-muted">
        <Store className="size-7 text-muted-foreground" aria-hidden />
      </span>
      <h1 className="text-2xl font-black">{t("store.unavailableTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("store.unavailableBody")}</p>
      <a
        href={waLink(t("store.whatsapp"))}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-primary px-5 font-bold text-primary-foreground"
      >
        <MessageCircle className="size-4" aria-hidden />
        {t("store.whatsapp")}
      </a>
    </div>
  );
}

/* ------------------------------------------------------------------ shell */
export function StoreChrome({ children }: { children: ReactNode }) {
  const app = useApp();
  const { t } = app;
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  if (app.storeStatus === "unavailable") {
    return (
      <div>
        <Header onCart={() => setCartOpen(true)} onMenu={() => setMenuOpen(true)} />
        <StoreUnavailable />
        <Footer />
        <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
        <MenuDrawer open={menuOpen} onOpenChange={setMenuOpen} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      {!announcementDismissed && (
        <div data-chrome className="relative bg-ink text-ink-foreground">
          <p className="mx-auto max-w-7xl px-10 py-1.5 text-center text-[11px] font-bold sm:text-xs">
            {t("store.announcement")}
          </p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label={t("store.dismiss")}
            className="absolute inset-e-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full hover:bg-current/10"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}

      <Header onCart={() => setCartOpen(true)} onMenu={() => setMenuOpen(true)} />

      {app.storeStatus === "paused" && (
        <div role="status" className="border-b bg-warning-soft text-warning">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2 text-xs font-bold">
            <span className="rounded-full bg-warning px-2 py-0.5 text-[10px] font-black text-on-warning">
              {t("demo.paused")}
            </span>
            {t("store.pausedBody")}
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <Footer />

      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
      <MenuDrawer open={menuOpen} onOpenChange={setMenuOpen} />

      {app.settings.floatingWhatsapp && (
        <a
          data-chrome
          href={waLink(t("store.whatsapp"))}
          target="_blank"
          rel="noreferrer"
          aria-label={t("store.whatsappFab")}
          title={t("store.whatsappFab")}
          className="group fixed bottom-4 inset-e-3 z-40 block drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)] motion-safe:animate-fab hover:paused"
        >
          <SocialGlyph
            channel="whatsapp"
            className="size-14 transition-transform duration-200 group-hover:scale-110"
          />
        </a>
      )}
    </div>
  );
}
