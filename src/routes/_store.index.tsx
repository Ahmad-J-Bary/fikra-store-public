import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { STORE } from "@/lib/store-config";
import { cn } from "@/lib/utils";
import { ProductCard } from "@/components/store/ProductCard";
import { BannerArt } from "@/components/store/ProductArt";
import { categoryIcon } from "@/components/store/categories";
import { ProductGridSkeleton, Skeleton } from "@/components/kit";
import { useSimulatedLoad } from "@/lib/use-simulated-load";
import { SocialLinks } from "@/components/store/SocialBar";

export const Route = createFileRoute("/_store/")({
  head: () => ({
    meta: [
      { title: "متجر فكرة | منتجات ذكية مختارة" },
      {
        name: "description",
        content: "سماعات، ساعات ذكية، منزل ذكي وشواحن — اطلب من متجر فكرة عبر واتساب.",
      },
      { property: "og:title", content: "متجر فكرة | منتجات ذكية مختارة" },
      { property: "og:description", content: "اطلب منتجات ذكية مختارة عبر واتساب." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

/* --------------------------------------------------------------- hero */
function HeroCarousel() {
  const app = useApp();
  const { t } = app;
  const slides = app.banners.filter((banner) => banner.active);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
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
            {(slide.title?.[app.lang] ?? t(slide.titleKey)).split("\n").map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-3 max-w-md text-sm text-muted-foreground md:text-base">
            {slide.body?.[app.lang] ?? t(slide.bodyKey)}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              to="/shop"
              className="inline-flex min-h-12 items-center rounded-2xl bg-primary px-5 text-sm font-extrabold text-primary-foreground shadow-card transition hover:bg-primary-hover"
            >
              {t("home.shopNow")}
            </Link>
            <Link
              to="/shop"
              search={{ offers: true }}
              className="inline-flex min-h-12 items-center rounded-2xl border bg-surface px-5 text-sm font-extrabold transition hover:bg-muted"
            >
              {t("home.viewOffers")}
            </Link>
          </div>
        </div>
        <div className="relative min-h-52 md:min-h-full">
          {slide.image ? (
            <img
              src={mediaUrl(slide.image)}
              alt={slide.title?.[app.lang] ?? t(slide.titleKey)}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <BannerArt hue={slide.hue} className="absolute inset-0" />
          )}
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <div className="absolute bottom-3 start-4 z-20 flex gap-1.5">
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
          <div className="absolute bottom-2 end-3 z-20 flex gap-1">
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

/* --------------------------------------------------------------- sections */
function RailHeading({
  title,
  search,
  to = "/shop",
}: {
  title: string;
  search: Record<string, string | boolean>;
  to?: "/shop" | "/categories";
}) {
  const { t } = useApp();
  const linkClass =
    "inline-flex shrink-0 items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground";
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-xl font-black tracking-tight md:text-2xl">{title}</h2>
      {to === "/categories" ? (
        <Link to="/categories" className={linkClass}>
          {t("common.viewAll")}
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      ) : (
        <Link to="/shop" search={search} className={linkClass}>
          {t("common.viewAll")}
          <ArrowLeft className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

const rail =
  "no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0";

// Categories become one swipeable row on phones, then a tidy grid on desktop.
const categoryRail =
  "no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-6 md:gap-3 md:overflow-visible md:px-0";

function HomeSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-5">
      <Skeleton className="h-72 w-full rounded-[2rem] md:h-80" />
      <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <ProductGridSkeleton count={4} />
    </div>
  );
}

function HomePage() {
  const app = useApp();
  const { t } = app;
  const loading = useSimulatedLoad(520);
  const products = app.activeProducts;
  const featured = products.filter((p) => p.featured).slice(0, 8);
  const offers = products.filter((p) => p.discount).slice(0, 8);
  const fresh = products.slice(0, 8);

  if (loading) return <HomeSkeleton />;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-4 md:pt-6">
      {app.sections.hero && <HeroCarousel />}

      <div className="mt-4 rounded-3xl border bg-surface-muted/60 p-2.5">
        <SocialLinks variant="strip" />
      </div>

      {app.sections.categories && (
        <section className="mt-9">
          <RailHeading title={t("home.categories")} search={{}} to="/categories" />
          <div className={categoryRail}>
            {app.storeCategories.map((category) => {
              const Icon = categoryIcon(category.slug);
              return (
                <Link
                  key={category.slug}
                  to="/shop"
                  search={{ cat: category.slug }}
                  className="group flex w-[5.5rem] shrink-0 snap-start flex-col items-center gap-2 rounded-3xl border bg-card p-3 text-center transition hover:-translate-y-0.5 hover:shadow-card sm:w-[6.5rem] sm:p-4 md:w-auto"
                >
                  {category.image ? (
                    <img
                      src={mediaUrl(category.image)}
                      alt={category.name[app.lang]}
                      loading="lazy"
                      className="size-12 rounded-2xl object-cover sm:size-14"
                    />
                  ) : (
                    <span className="grid size-12 place-items-center rounded-2xl bg-secondary transition group-hover:bg-accent sm:size-14">
                      <Icon className="size-6" strokeWidth={1.5} aria-hidden />
                    </span>
                  )}
                  <span className="text-[11px] font-bold leading-snug sm:text-sm">
                    {category.name[app.lang]}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {app.sections.featured && featured.length > 0 && (
        <section className="mt-10">
          <RailHeading title={t("home.featured")} search={{ featured: true }} />
          <div className={rail}>
            {featured.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                className="min-w-[47%] sm:min-w-[31%] md:min-w-0"
              />
            ))}
          </div>
        </section>
      )}

      {app.sections.offers && offers.length > 0 && (
        <section className="mt-10">
          <RailHeading title={t("home.offers")} search={{ offers: true }} />
          <div className={rail}>
            {offers.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                className="min-w-[47%] sm:min-w-[31%] md:min-w-0"
              />
            ))}
          </div>
        </section>
      )}

      {app.sections.new && fresh.length > 0 && (
        <section className="mt-10">
          <RailHeading title={t("home.newTitle")} search={{ fresh: true }} />
          <div className={rail}>
            {fresh.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                className="min-w-[47%] sm:min-w-[31%] md:min-w-0"
              />
            ))}
          </div>
        </section>
      )}

      <section className="mt-12 grid gap-3 md:grid-cols-3">
        {[
          { Icon: MessageCircle, title: t("home.trust1Title"), body: t("home.trust1Body") },
          { Icon: Truck, title: t("home.trust2Title"), body: t("home.trust2Body") },
          { Icon: ShieldCheck, title: t("home.trust3Title"), body: t("home.trust3Body") },
        ].map(({ Icon, title, body }) => (
          <div key={title} className="flex items-start gap-3 rounded-3xl border bg-card p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground">
              <Icon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-extrabold">{title}</p>
              <p className="text-xs text-muted-foreground sm:text-sm">{body}</p>
            </div>
          </div>
        ))}
      </section>

      {app.sections.about && (
        <section className="mt-12 overflow-hidden rounded-[2rem] border bg-card">
          <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-10">
            <div>
              <h2 className="text-xl font-black md:text-2xl">{t("home.aboutTitle")}</h2>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{t("home.aboutBody")}</p>
              <Link
                to="/about"
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-2xl border bg-surface px-4 text-sm font-bold hover:bg-muted"
              >
                {t("home.aboutCta")}
                <ArrowLeft className="size-4" aria-hidden />
              </Link>
            </div>
            <div className="hidden text-end md:block">
              <p className="text-4xl font-black text-primary">{STORE.name[app.lang]}</p>
              <p className="ltr-iso mt-1 text-[10px] font-black tracking-[0.3em] text-muted-foreground">
                FIKRA STORE
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
