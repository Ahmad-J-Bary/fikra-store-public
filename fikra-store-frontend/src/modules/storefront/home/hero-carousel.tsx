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
      className="hero-glow relative overflow-hidden rounded-[2rem] border bg-card shadow-card"
    >
      <div className={cn("grid items-stretch", "md:grid-cols-[1.2fr_1fr]")}>
        <div className="relative z-10 p-6 md:p-12">
          <span className="inline-block rounded-full bg-accent px-3 py-1 text-[11px] font-black text-accent-foreground">
            {t("home.heroBadge")}
          </span>
          <h1 className="mt-3 text-3xl font-black leading-[1.2] tracking-tight md:text-5xl">
            {(slide.title?.ar ?? t(slide.titleKey)).split("\n").map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-3 max-w-md text-sm text-muted-foreground md:text-base">
            {slide.body?.ar ?? t(slide.bodyKey)}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={slide.href || "/shop"}
              className="inline-flex min-h-12 items-center rounded-2xl bg-primary px-5 text-sm font-extrabold text-primary-foreground shadow-card transition hover:bg-primary-hover"
            >
              {t("home.shopNow")}
            </a>
            <a
              href="/shop?offers=1"
              className="inline-flex min-h-12 items-center rounded-2xl border bg-surface px-5 text-sm font-extrabold transition hover:bg-muted"
            >
              {t("home.viewOffers")}
            </a>
          </div>
        </div>
        <div className="relative min-h-52 md:min-h-full">
          {slide.image && !brokenImages[slide.id] ? (
            <img
              src={mediaUrl(slide.image)}
              alt={slide.title?.ar ?? t(slide.titleKey)}
              className="absolute inset-0 size-full object-cover"
              onError={() =>
                setBrokenImages((current) => ({
                  ...current,
                  [slide.id]: true,
                }))
              }
            />
          ) : (
            <BannerArt hue={slide.hue} className="absolute inset-0" />
          )}
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <div className="absolute bottom-3 inset-s-4 z-20 flex gap-1.5">
            {slides.map((banner, i) => (
              <button
                key={banner.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${i + 1} / ${slides.length}`}
                aria-current={i === index}
                className={cn(
                  "h-2 rounded-full transition-all",
                  i === index ? "w-7 bg-primary" : "w-2 bg-foreground/25 hover:bg-foreground/40",
                )}
              />
            ))}
          </div>
          <div className="absolute bottom-2 inset-e-3 z-20 flex gap-1">
            <button
              type="button"
              onClick={() => setIndex((i) => (i + slides.length - 1) % slides.length)}
              aria-label={t("common.previous")}
              className="grid size-10 place-items-center rounded-full border bg-surface/90 backdrop-blur transition hover:bg-surface"
            >
              <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
              <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % slides.length)}
              aria-label={t("common.next")}
              className="grid size-10 place-items-center rounded-full border bg-surface/90 backdrop-blur transition hover:bg-surface"
            >
              <ChevronRight className="size-4 rtl:hidden" aria-hidden />
              <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
