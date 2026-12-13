import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Heart,
  Instagram,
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
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { STORE } from "@/lib/store-config";
import { waLink } from "@/lib/format";
import { cn } from "@/lib/utils";
import { QtyStepper } from "@/components/kit";
import { ProductArt } from "./ProductArt";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export function BrandMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <path
        d="M11 11V9a5 5 0 0 1 10 0v2"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="5" y="11" width="22" height="17" rx="4" fill="currentColor" />
      <path
        d="M11 18.5h5m-5 4h8"
        stroke="var(--color-background)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({ compact }: { compact?: boolean }) {
  const app = useApp();
  const lang = app.lang;
  return (
    <Link
      to="/"
      className="flex items-center gap-2.5 rounded-xl"
      aria-label={app.settings.storeName}
    >
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-card">
        {app.settings.logo ? (
          <img
            src={app.settings.logo}
            alt={app.settings.storeName}
            className="size-full object-cover"
          />
        ) : (
          <BrandMark />
        )}
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block text-base font-black tracking-tight">
            {app.settings.storeName}
          </span>
          <span className="ltr-iso block text-[9px] font-extrabold tracking-[0.2em] text-muted-foreground">
            FIKRA STORE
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
        className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        id="store-search"
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={app.t("store.searchPlaceholder")}
        className="h-11 w-full rounded-2xl border bg-surface ps-11 pe-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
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
  "relative grid size-11 shrink-0 place-items-center rounded-2xl border bg-surface transition hover:bg-muted";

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
    <div className="ms-auto flex items-center gap-1.5">
      <button
        type="button"
        className={cn(iconBtn, "md:hidden")}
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
          <span className="ltr-iso absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-black text-ink-foreground">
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
        className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground transition hover:bg-primary-hover"
        aria-label={`${t("store.cart")} (${app.cartCount})`}
      >
        <ShoppingBag className="size-5" aria-hidden />
        {app.cartCount > 0 && (
          <span className="ltr-iso absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-ink px-1 text-[10px] font-black text-ink-foreground">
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
  const [searchOpen, setSearchOpen] = useState(false);

  const categoryLinks = app.categories.map((category) => (
    <Link
      key={category.slug}
      to="/shop"
      search={{ cat: category.slug }}
      className="whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {category.name[app.lang]}
    </Link>
  ));

  return (
    <header data-chrome className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4">
        <button
          type="button"
          className={cn(iconBtn, "lg:hidden")}
          aria-label={t("store.menu")}
          onClick={onMenu}
        >
          <Menu className="size-5" aria-hidden />
        </button>
        <Logo />
        <div className="mx-1 hidden min-w-0 max-w-md flex-1 md:block">
          <SearchField />
        </div>
        <HeaderActions
          onCart={onCart}
          onOpenSearch={() => setSearchOpen((value) => !value)}
          searchOpen={searchOpen}
        />
      </div>

      <nav
        aria-label={t("store.categories")}
        className="mx-auto hidden max-w-7xl gap-1 px-4 pb-2 lg:flex"
      >
        <Link
          to="/shop"
          className="rounded-xl px-3 py-1.5 text-sm font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
          activeProps={{ className: "text-foreground" }}
        >
          {t("store.shopAll")}
        </Link>
        {categoryLinks}
        <Link
          to="/shop"
          search={{ offers: true }}
          className="rounded-xl bg-accent px-3 py-1.5 text-sm font-bold text-accent-foreground"
        >
          {t("store.offers")}
        </Link>
      </nav>

      {searchOpen && (
        <div className="border-t px-3 py-2 md:hidden">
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
        {app.cartDetails.map(({ product, qty, lineUsd }) => (
          <li key={product.id} className="flex gap-3 rounded-2xl border bg-surface p-2.5">
            <Link
              to="/product/$"
              params={{ _splat: product.slug }}
              onClick={onNavigate}
              className="size-20 shrink-0 overflow-hidden rounded-xl"
            >
              <ProductArt product={product} className="size-full rounded-none" iconClass="size-7" />
            </Link>
            <div className="grid min-w-0 flex-1 gap-1">
              <div className="flex items-start justify-between gap-2">
                <Link
                  to="/product/$"
                  params={{ _splat: product.slug }}
                  onClick={onNavigate}
                  className="line-clamp-2 text-sm font-bold leading-snug hover:underline"
                >
                  {product.name[app.lang]}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    const removed = { productId: product.id, qty };
                    app.removeLine(product.id);
                    toast.success(t("cart.removed"), {
                      description: product.name[app.lang],
                      action: {
                        label: t("common.undo"),
                        onClick: () => app.addToCart(removed.productId, removed.qty),
                      },
                    });
                  }}
                  aria-label={`${t("common.remove")} ${product.name[app.lang]}`}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              <p className="ltr-iso text-xs text-muted-foreground">
                {app.money(lineUsd / qty)}
              </p>
              {product.availability === "soldout" && (
                <p className="text-xs font-bold text-danger">{t("cart.soldOutLine")}</p>
              )}
              <div className="mt-1 flex items-center justify-between gap-2">
                <QtyStepper
                  compact
                  value={qty}
                  max={app.maxQty}
                  onChange={(next) => app.setQty(product.id, next)}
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
        <div className="flex items-center justify-between text-sm font-bold">
          <span>{t("cart.subtotal")}</span>
          <span className="ltr-iso text-lg font-black">{app.money(app.cartTotalUsd)}</span>
        </div>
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
          <p className="px-2 pt-2 text-xs font-black uppercase tracking-wide text-muted-foreground">
            {t("store.categories")}
          </p>
          <Link
            to="/shop"
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
          >
            {t("store.shopAll")}
          </Link>
          {app.categories.map((category) => (
            <Link
              key={category.slug}
              to="/shop"
              search={{ cat: category.slug }}
              onClick={() => onOpenChange(false)}
              className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
            >
              {category.name[app.lang]}
            </Link>
          ))}
          <Link
            to="/shop"
            search={{ offers: true }}
            onClick={() => onOpenChange(false)}
            className="rounded-xl px-3 py-2.5 font-bold hover:bg-muted"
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
          <p className="max-w-xs text-sm opacity-80">{STORE.tagline[app.lang]}</p>
          <div className="flex gap-2">
            <a
              href={waLink(t("store.whatsapp"))}
              target="_blank"
              rel="noreferrer"
              aria-label={t("store.whatsapp")}
              className="grid size-11 place-items-center rounded-xl border border-current/20 transition hover:border-current/40"
            >
              <MessageCircle className="size-5" aria-hidden />
            </a>
            <span className="grid size-11 place-items-center rounded-xl border border-current/20 opacity-80">
              <Instagram className="size-5" aria-hidden />
            </span>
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
        </nav>

        <div className="grid content-start gap-2 text-sm">
          <p className="font-extrabold">{t("content.contactTitle")}</p>
          <p className="ltr-iso opacity-80">{app.settings.phone}</p>
          <p className="opacity-80">
            {t("content.address")}: {app.settings.address}
          </p>
          <p className="opacity-80">
            {t("store.hours")}: {app.settings.hours}
          </p>
          <a
            href={waLink(t("store.whatsapp"))}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex w-fit items-center gap-2 rounded-xl border border-current/20 px-3 py-2 text-xs font-extrabold transition hover:border-current/40"
          >
            <MessageCircle className="size-4" aria-hidden />
            {t("store.whatsapp")}
          </a>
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
        © {year} {app.settings.storeName} — <span className="ltr-iso">FIKRA STORE</span>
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
            className="absolute end-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full hover:bg-current/10"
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
          className="fixed bottom-5 end-4 grid size-14 place-items-center rounded-full bg-success text-on-success shadow-lift transition hover:scale-105"
        >
          <MessageCircle className="size-6" aria-hidden />
        </a>
      )}
    </div>
  );
}
