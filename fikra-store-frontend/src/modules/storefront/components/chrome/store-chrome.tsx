import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SocialGlyph } from "../SocialIcons";
import { useApp } from "@/shared/lib/app-state";
import { waLink } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { useAppLocation } from "@/shared/navigation";
import { Header } from "./header";
import { StoreUnavailable } from "./store-unavailable";
import { Footer } from "./footer";
import { BottomNav } from "./bottom-nav";
import { atScrollBottom } from "./chrome-nav-scroll";
import { isFikraBrandChrome } from "@/shared/lib/palettes";

export function StoreChrome({ children }: { children: ReactNode }) {
  const app = useApp();
  const { t } = app;
  const isBrand = isFikraBrandChrome(app.theme.palette);
  const productPage = useAppLocation().pathname.startsWith("/product/");

  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const bagHeaderRef = useRef<HTMLDivElement>(null);

  /**
   * The shopping-bag handle collapses first. The page does not scroll
   * until the handle is fully gone. After that the page scrolls normally.
   */
  useEffect(() => {
    if (!isBrand || productPage) return;

    const shell = bagHeaderRef.current;
    if (!shell) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const collapseDistance = 120;
    let progress = window.scrollY > 0 ? 1 : 0;
    let touchY: number | null = null;

    // Overlays and inner scroll areas handle their own scroll.
    const ownsScroll = (target: EventTarget | null) => {
      let node = target instanceof Element ? target : null;

      while (node && node !== document.body && node !== document.documentElement) {
        const style = window.getComputedStyle(node);

        if (style.position === "fixed") return true;

        if (
          (style.overflowY === "auto" || style.overflowY === "scroll") &&
          node.scrollHeight > node.clientHeight + 1
        ) {
          return true;
        }

        node = node.parentElement;
      }

      return false;
    };

    const apply = (next: number) => {
      progress = Math.min(1, Math.max(0, next));
      shell.style.setProperty("--bag-collapse-progress", progress.toFixed(4));
    };

    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey || ownsScroll(event.target)) return;

      const down = event.deltaY > 0;

      if ((down && progress < 1) || (!down && progress > 0 && window.scrollY <= 0)) {
        event.preventDefault();
        apply(progress + event.deltaY / collapseDistance);
      }
    };

    const handleTouchStart = (event: TouchEvent) => {
      touchY = event.touches[0]?.clientY ?? null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (touchY == null || ownsScroll(event.target)) return;

      const y = event.touches[0]?.clientY;
      if (y == null) return;

      const delta = touchY - y;
      touchY = y;

      if ((delta > 0 && progress < 1) || (delta < 0 && progress > 0 && window.scrollY <= 0)) {
        if (event.cancelable) event.preventDefault();
        apply(progress + delta / collapseDistance);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

      if (typing || event.ctrlKey || event.metaKey || event.altKey) return;

      const step = event.key === "PageDown" || event.key === "PageUp" ? 0.7 : 0.35;

      if (
        (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") &&
        progress < 1
      ) {
        event.preventDefault();
        apply(progress + step);
      } else if (
        (event.key === "ArrowUp" || event.key === "PageUp") &&
        progress > 0 &&
        window.scrollY <= 0
      ) {
        event.preventDefault();
        apply(progress - step);
      }
    };

    // Reopen the handle once the page returns to the top.
    const handleScroll = () => {
      if (progress >= 1 && window.scrollY === 0) apply(0);
    };

    apply(progress);

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll);

      shell.style.removeProperty("--bag-collapse-progress");
    };
  }, [isBrand, productPage]);

  /**
   * The storefront header hides while the page scrolls down and comes back
   * on the first upward scroll, on every customer page.
   */
  useEffect(() => {
    const root = document.documentElement;
    let lastY = window.scrollY;
    let hidden = false;

    const setHidden = (next: boolean) => {
      if (hidden === next) return;
      hidden = next;
      root.toggleAttribute("data-nav-hidden", next);
    };

    const handleScroll = () => {
      const y = Math.max(0, window.scrollY);
      const doc = document.documentElement;

      if (
        y <= 8 ||
        atScrollBottom(y, window.innerHeight, doc.scrollHeight)
      ) {
        lastY = y;
        setHidden(false);
        return;
      }

      const delta = y - lastY;
      if (Math.abs(delta) < 6) return;

      if (delta > 0) {
        if (y > 72) setHidden(true);
      } else {
        setHidden(false);
      }

      lastY = y;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      root.removeAttribute("data-nav-hidden");
    };
  }, []);

  const fabClass =
    "group fixed inset-e-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 block drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)] motion-safe:animate-fab hover:paused md:bottom-4";

  /**
   * The announcement handle and the storefront header are one sticky unit
   * for the Fikra brand palette.
   *
   * Other palettes retain the original announcement bar and sticky header.
   */
  const chromeHeader = isBrand ? (
    productPage ? (
      <div data-chrome className="sticky top-0 z-40">
        <Header />
      </div>
    ) : (
      <div ref={bagHeaderRef} data-chrome className="fikra-bag-shell" data-bag-header>
        <div className="fikra-bag-handle">
          {/* Back half of the handle ring: the strip sits above it on the right */}
          <span className="fikra-bag-handle-loop" aria-hidden="true" />

          {/* Continuous announcement strip that passes through the handle opening */}
          <div
            className={cn("fikra-bag-announcement", announcementDismissed && "is-dismissed")}
            role="status"
            aria-hidden={announcementDismissed}
            inert={announcementDismissed}
          >
            <p className="fikra-bag-announcement-text">{t("store.announcement")}</p>

            <button
              type="button"
              onClick={() => setAnnouncementDismissed(true)}
              aria-label={t("store.dismiss")}
              className="fikra-bag-dismiss"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Front half of the handle ring: it overlaps the strip on the left */}
          <span className="fikra-bag-handle-loop fikra-bag-handle-loop-front" aria-hidden="true" />
        </div>

        <Header />
      </div>
    )
  ) : (
    // Keep your existing non-brand implementation unchanged.
    <>
      {!productPage && !announcementDismissed && (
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

      <Header />
    </>
  );

  if (app.storeStatus === "unavailable") {
    return (
      <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        {chromeHeader}
        <StoreUnavailable />
        {!productPage && <Footer />}
        <BottomNav />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0",
        productPage
          ? "h-dvh overflow-hidden md:h-auto md:min-h-screen md:overflow-visible"
          : "min-h-screen",
      )}
    >
      {chromeHeader}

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

      <main className={cn("flex-1", productPage && "min-h-0 max-md:overflow-y-auto")}>
        {children}
      </main>

      {!productPage && <Footer />}

      <BottomNav />

      {app.settings.floatingWhatsapp && (
        <a
          data-chrome
          href={waLink(t("store.whatsapp"))}
          target="_blank"
          rel="noreferrer"
          aria-label={t("store.whatsappFab")}
          title={t("store.whatsappFab")}
          className={fabClass}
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
