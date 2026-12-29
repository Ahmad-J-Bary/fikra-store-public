import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { customerHasDiscount } from "@/shared/lib/mock";
import { mediaUrl } from "@/shared/lib/api";
import { STORE } from "@/shared/lib/store-config";
import { ProductCard } from "@/modules/storefront/components/ProductCard";
import { categoryIcon } from "@/modules/storefront/components/categories";
import { SocialLinks } from "@/modules/storefront/components/SocialBar";
import { homeQueryOptions } from "@fikra/query";

import { HeroCarousel } from "@/modules/storefront/home/hero-carousel";
import { RailHeading } from "@/modules/storefront/home/rail-heading";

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
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQueryOptions()),
  component: HomePage,
});

const rail =
  "no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0";

// Categories become one swipeable row on phones, then a tidy grid on desktop.
const categoryRail =
  "no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-6 md:gap-3 md:overflow-visible md:px-0";

function HomePage() {
  const app = useApp();
  const { t } = app;
  const home = Route.useLoaderData();
  const products = app.activeProducts;
  const featured = products.filter((p) => p.featured).slice(0, 8);
  const offers = products.filter((p) => customerHasDiscount(p, app.customerTier)).slice(0, 8);
  const fresh = products.slice(0, 8);
  const sections = home.sections;
  const banners = home.banners.map((banner) => ({
    id: banner.id,
    titleKey: banner.titleKey,
    bodyKey: banner.bodyKey,
    hue: banner.hue,
    active: banner.active,
    href: banner.href,
    ...(banner.title ? { title: banner.title } : {}),
    ...(banner.body ? { body: banner.body } : {}),
    ...(banner.image ? { image: banner.image } : {}),
  }));

  return (
    <>
      {sections.hero && <HeroCarousel banners={banners} />}

      <div className="mx-auto max-w-7xl px-4 pt-4 md:pt-6">
        <div className="md:rounded-3xl md:border md:bg-surface-muted/60 md:p-2.5">
          <SocialLinks variant="strip" />
        </div>

        {sections.categories && (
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
                    className="group relative flex aspect-[4/5] w-28 shrink-0 snap-start items-end overflow-hidden rounded-2xl border bg-card shadow-card transition duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-lift sm:w-32 md:w-auto"
                  >
                    {category.image ? (
                      <img
                        src={mediaUrl(category.image)}
                        alt={category.name.ar}
                        loading="lazy"
                        className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <span className="absolute inset-0 grid place-items-center bg-accent text-accent-foreground">
                        <Icon className="size-10" strokeWidth={1.5} aria-hidden />
                      </span>
                    )}
                    <span
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/60 via-black/20 to-transparent"
                      aria-hidden
                    />
                    <span className="relative z-1 block w-full p-1.5">
                      <span className="line-clamp-2 rounded-xl bg-white/15 px-2 py-1.5 text-center text-[11px] font-extrabold leading-tight text-white ring-1 ring-white/25 shadow-card backdrop-blur-md transition duration-300 group-hover:bg-primary/90 group-hover:text-primary-foreground group-hover:ring-primary sm:text-xs">
                        {category.name.ar}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {sections.featured && featured.length > 0 && (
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

        {sections.offers && offers.length > 0 && (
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

        {sections.new && fresh.length > 0 && (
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

        {sections.about && (
          <section className="mt-12 overflow-hidden rounded-[2rem] border bg-card">
            <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-10">
              <div>
                <h2 className="text-xl font-black md:text-2xl">{t("home.aboutTitle")}</h2>
                <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                  {t("home.aboutBody")}
                </p>
                <Link
                  to="/about"
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-2xl border bg-surface px-4 text-sm font-bold hover:bg-muted"
                >
                  {t("home.aboutCta")}
                  <ArrowLeft className="size-4" aria-hidden />
                </Link>
              </div>
              <div className="hidden text-end md:block">
                <p className="text-4xl font-black text-primary">{STORE.name.ar}</p>
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
