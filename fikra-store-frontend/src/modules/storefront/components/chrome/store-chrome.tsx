import { useAppLocation } from "@/shared/navigation";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SocialGlyph } from "../SocialIcons";
import { useApp } from "@/shared/lib/app-state";
import { waLink } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Header } from "./header";
import { StoreUnavailable } from "./store-unavailable";
import { Footer } from "./footer";
import { BottomNav } from "./bottom-nav";

export function StoreChrome({ children }: { children: ReactNode }) {
  const app = useApp();
  const { t } = app;
  const location = useAppLocation();

  const isBrand = app.theme.palette === "brand";
  const onProduct = location.pathname.startsWith("/product/");

  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const bagHeaderRef = useRef<HTMLDivElement>(null);

  /**
   * Continuously collapse the shopping-bag handle according
   * to the actual scroll position.
   *
   * 0px   = fully expanded
   * 140px = fully collapsed
   */
  useEffect(() => {
    if (!isBrand) return;

    const shell = bagHeaderRef.current;
    if (!shell) return;

    const collapseDistance = 140;
    let animationFrame = 0;

    const updateProgress = () => {
      const progress = Math.min(1, Math.max(0, window.scrollY / collapseDistance));

      shell.style.setProperty("--bag-collapse-progress", progress.toFixed(4));
    };

    const handleScroll = () => {
      if (animationFrame) return;

      animationFrame = window.requestAnimationFrame(() => {
        animationFrame = 0;
        updateProgress();
      });
    };

    // Correct initial state, including pages opened at a scroll offset.
    updateProgress();

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);

      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
      }

      shell.style.removeProperty("--bag-collapse-progress");
    };
  }, [isBrand]);

  const fabClass = cn(
    "group fixed inset-e-3 z-40 block drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)] motion-safe:animate-fab hover:paused md:bottom-4",
    onProduct
      ? "bottom-[calc(9.75rem+env(safe-area-inset-bottom))] lg:bottom-4"
      : "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]",
  );

  /**
   * The announcement handle and the storefront header are one sticky unit
   * for the Fikra brand palette.
   *
   * Other palettes retain the original announcement bar and sticky header.
   */
  const chromeHeader = isBrand ? (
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
  ) : (
    // Keep your existing non-brand implementation unchanged.
    <>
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

      <Header />
    </>
  );

  if (app.storeStatus === "unavailable") {
    return (
      <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        {chromeHeader}
        <StoreUnavailable />
        <Footer />
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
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

      <main className="flex-1">{children}</main>

      <Footer />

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
