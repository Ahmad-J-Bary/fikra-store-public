import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BannerArt } from "@/modules/storefront/components/ProductArt";
import { mediaUrl } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import type { Banner } from "@/shared/lib/mock";
import { DEFAULT_HOME_BANNERS } from "@fikra/types";

export function HeroCarousel({ banners }: { banners?: Banner[] }) {
  const app = useApp();
  const { t } = app;
  const source = banners ?? app.banners;
  const slides =
    source.length > 0
      ? source.filter((banner) => banner.active)
      : DEFAULT_HOME_BANNERS.filter((banner) => banner.active);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, true>>({});
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 5200);
    return () => window.clearInterval(id);
  }, [paused, slides.length]);

  if (slides.length === 0) return null;
  const slide = slides[index % slides.length]!;
  const title = (slide.title?.ar ?? t(slide.titleKey)).trim();
  const body = (slide.body?.ar ?? t(slide.bodyKey)).trim();

  // Long titles step down in size so every slide keeps the same frame.
  const titleSize =
    title.length > 56
      ? "text-xl sm:text-2xl lg:text-3xl"
      : title.length > 34
        ? "text-2xl sm:text-3xl lg:text-4xl"
        : title.length > 18
          ? "text-3xl sm:text-4xl lg:text-5xl"
          : "text-[2rem] sm:text-5xl lg:text-6xl";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("home.hero1Title")}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(event) => {
        touchX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchX.current == null) return;
        const delta = (event.changedTouches[0]?.clientX ?? 0) - touchX.current;
        if (Math.abs(delta) > 40) {
          const dir = app.isRtl ? -1 : 1;
          setIndex((i) => (i + (delta * dir < 0 ? 1 : slides.length - 1)) % slides.length);
        }
        touchX.current = null;
      }}
      className="fikra-hero relative isolate w-full overflow-hidden bg-ink text-white"
    >
      <div className="absolute inset-0">
        {slide.image && !brokenImages[slide.id] ? (
          <img
            key={slide.id}
            src={mediaUrl(slide.image)}
            alt=""
            className="size-full object-cover"
            onError={() =>
              setBrokenImages((current) => ({
                ...current,
                [slide.id]: true,
              }))
            }
          />
        ) : (
          <BannerArt hue={slide.hue} className="size-full" />
        )}
        <div aria-hidden className="fikra-hero-scrim absolute inset-0" />
      </div>

      <div className="relative mx-auto flex h-[420px] w-full max-w-7xl flex-col justify-end overflow-hidden px-5 pb-8 pt-16 sm:h-[460px] sm:px-6 md:h-[540px] md:justify-center md:pb-14 md:pt-14 lg:h-[600px] lg:px-8">
        <div className="max-w-xl lg:max-w-2xl">
          <span className="inline-block rounded-full bg-primary px-3 py-1 text-[11px] font-extrabold text-primary-foreground">
            {t("home.heroBadge")}
          </span>
          <div className="mt-4 flex h-[4.6rem] items-center sm:h-[6.9rem] lg:h-[8.6rem]">
            <h1
              className={cn(
                "line-clamp-2 max-w-2xl whitespace-pre-line font-black leading-[1.15] tracking-tight",
                titleSize,
              )}
            >
              {title}
            </h1>
          </div>
          <div className="mt-2 flex h-[2.8rem] items-start sm:h-[3.2rem]">
            <p className="line-clamp-2 max-w-md text-sm leading-[1.6] text-white/85 sm:text-base">
              {body}
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a
              href={slide.href || "/shop"}
              className="inline-flex min-h-12 items-center rounded-2xl bg-primary px-6 text-sm font-extrabold text-primary-foreground transition hover:bg-primary-hover"
            >
              {t("home.shopNow")}
            </a>
            <a
              href="/shop?offers=1"
              className="inline-flex min-h-12 items-center rounded-2xl border border-white/35 bg-white/10 px-6 text-sm font-extrabold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              {t("home.viewOffers")}
            </a>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="mt-8 flex items-center justify-between gap-3">
            <div className="flex gap-1.5">
              {slides.map((banner, i) => (
                <button
                  key={banner.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`${i + 1} / ${slides.length}`}
                  aria-current={i === index}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    i === index ? "w-7 bg-primary" : "w-2.5 bg-white/40 hover:bg-white/70",
                  )}
                />
              ))}
            </div>
            <div className="flex gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={() => setIndex((i) => (i + slides.length - 1) % slides.length)}
                aria-label={t("common.previous")}
                className="grid size-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
                <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setIndex((i) => (i + 1) % slides.length)}
                aria-label={t("common.next")}
                className="grid size-10 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <ChevronRight className="size-4 rtl:hidden" aria-hidden />
                <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
              </button>
            </div>
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + slides.length - 1) % slides.length)}
            aria-label={t("common.previous")}
            className="absolute inset-s-4 top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20 lg:grid"
          >
            <ChevronLeft className="size-5 rtl:hidden" aria-hidden />
            <ChevronRight className="hidden size-5 rtl:block" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % slides.length)}
            aria-label={t("common.next")}
            className="absolute inset-e-4 top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20 lg:grid"
          >
            <ChevronRight className="size-5 rtl:hidden" aria-hidden />
            <ChevronLeft className="hidden size-5 rtl:block" aria-hidden />
          </button>
        </>
      )}
    </section>
  );
}
