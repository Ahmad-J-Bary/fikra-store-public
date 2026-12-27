import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronDown, Heart, Play, Share2, ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatDuration, useVideoMeta } from "@/modules/storefront/product/use-video-meta";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { mediaUrl } from "@/shared/lib/api";
import type { Currency } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  AvailabilityBadge,
  EmptyState,
  PriceBlock,
  QtyStepper,
  WholesalePrices,
} from "@/shared/kit";
import { ProductArt } from "@/modules/storefront/components/ProductArt";
import { CurrencySwitch } from "@/modules/storefront/components/chrome/currency-switch";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";

export const Route = createFileRoute("/_store/product/$")({
  head: () => ({ meta: [{ title: "منتج | متجر فكرة" }] }),
  component: ProductPage,
});

function ProductPage() {
  const { _splat } = Route.useParams();
  const app = useApp();
  const { t } = app;
  const slug = (_splat ?? "").trim();
  // activeProducts already drops drafts, hidden products and hidden categories for this customer type.
  const product = app.activeProducts.find((item) => item.slug === slug);
  const [qty, setQty] = useState(1);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [selectedColorId, setSelectedColorId] = useState<string | null>(null);
  const [colorOpen, setColorOpen] = useState(false);
  const [descOpen, setDescOpen] = useState(false);
  const [viewCurrency, setViewCurrency] = useState<Currency>(app.currency);
  const dragX = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const videoSrc = mediaUrl(product?.videoUrl);
  const videoMeta = useVideoMeta(videoSrc);

  const productId = product?.id;
  useEffect(() => {
    setQty(1);
    setIndex(0);
    setZoom(false);
    setDescOpen(false);
    const list = product?.colors ?? [];
    const firstImage = product?.images?.[0];
    const match = list.find((color) => color.image && color.image === firstImage);
    setSelectedColorId(match?.id ?? list[0]?.id ?? null);
    setViewCurrency(app.currency);
    // Only reset when another product opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  useEffect(() => {
    setViewCurrency(app.currency);
  }, [app.currency]);

  /**
   * Mobile product media shrinks in place while the page scrolls down.
   * The gallery stays pinned at the top and scales up to a small card;
   * the details sheet slides over it. Desktop keeps its sticky column.
   */
  useEffect(() => {
    const root = rootRef.current;
    const gallery = galleryRef.current;
    if (!root || !gallery) return;

    const mobile = window.matchMedia("(max-width: 1023px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!mobile.matches || reduced.matches) {
        root.style.removeProperty("--pdp-shrink");
        return;
      }
      const distance = (gallery.offsetHeight || 1) * 1.25;
      const progress = Math.min(1, Math.max(0, window.scrollY / distance));
      root.style.setProperty("--pdp-shrink", progress.toFixed(3));
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    mobile.addEventListener("change", schedule);
    reduced.addEventListener("change", schedule);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mobile.removeEventListener("change", schedule);
      reduced.removeEventListener("change", schedule);
      root.style.removeProperty("--pdp-shrink");
    };
  }, [productId]);

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-10">
        <EmptyState
          title={t("product.notFoundTitle")}
          body={t("product.notFoundBody")}
          action={
            <Link
              to="/shop"
              className="min-h-11 rounded-2xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
            >
              {t("store.shopAll")}
            </Link>
          }
        />
      </div>
    );
  }

  const colors = product.colors ?? [];
  // Real photos first. The hue placeholders are only for products without a photo.
  // A color image that is not in the product images still shows in the gallery.
  const colorImages = colors
    .map((color) => color.image)
    .filter((image): image is string => Boolean(image));
  const images = product.images?.length
    ? Array.from(new Set([...product.images, ...colorImages]))
    : product.hues;
  const hasVideo = Boolean(videoSrc);
  const isVideo = hasVideo && index === images.length;
  const total = images.length + (hasVideo ? 1 : 0);
  const soldOut = product.availability === "soldout";
  const fav = app.favorites.includes(product.id);
  const selectedColor = colors.find((color) => color.id === selectedColorId);
  const description = product.description.ar?.trim();
  const longDescription = description.length > 140;
  const productUrl =
    typeof window === "undefined" ? "" : `${window.location.origin}/product/${product.slug}`;

  const goTo = (nextIndex: number) => {
    const normalized = ((nextIndex % total) + total) % total;
    setIndex(normalized);
    const url = product.images?.[normalized];
    const match = url ? colors.find((color) => color.image === url) : undefined;
    setSelectedColorId(match ? match.id : null);
  };
  const next = (dir: 1 | -1) => goTo(index + dir);

  const selectColor = (color: { id: string; image?: string | undefined }) => {
    setSelectedColorId(color.id);
    const imageIndex = color.image ? (product.images?.indexOf(color.image) ?? -1) : -1;
    if (imageIndex >= 0) setIndex(imageIndex);
  };

  const share = async () => {
    const url = productUrl;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name.ar, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success(t("product.linkCopied"));
    } catch {
      toast.error(t("common.error"));
    }
  };

  return (
    <div
      ref={rootRef}
      className="relative max-md:flex max-md:h-full max-md:min-h-0 max-md:flex-col max-md:overflow-hidden md:pb-16 lg:pb-10"
    >
      <div className="pt-0 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col sm:pt-5 lg:mx-auto lg:grid lg:max-w-7xl lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10 lg:px-4">
        <section
          ref={galleryRef}
          aria-label={t("product.gallery")}
          className="min-w-0 max-md:flex max-md:shrink-0 max-md:flex-col max-lg:sticky max-lg:top-0 max-lg:z-0"
        >
          <div className="max-md:flex max-md:flex-col sm:mx-auto sm:max-w-7xl sm:px-4 lg:sticky lg:top-24 lg:mx-0 lg:max-w-none lg:px-0">
            <div
              className={cn(
                "fikra-pdp-stage relative w-full overflow-hidden border-b select-none [touch-action:pan-y_pinch-zoom] sm:rounded-3xl sm:border",
                !isVideo && "cursor-zoom-in",
              )}
              onPointerDown={(event) => {
                if (event.pointerType === "mouse" && event.button !== 0) return;
                if ((event.target as HTMLElement).closest("button")) return;
                dragX.current = event.clientX;
              }}
              onPointerUp={(event) => {
                if (dragX.current == null) return;
                const delta = event.clientX - dragX.current;
                dragX.current = null;
                if (Math.abs(delta) > 40) {
                  next(delta * (app.isRtl ? -1 : 1) < 0 ? 1 : -1);
                  return;
                }
                if (!isVideo) setZoom(true);
              }}
              onPointerCancel={() => {
                dragX.current = null;
              }}
              onDragStart={(event) => event.preventDefault()}
            >
              <div className="mx-auto flex h-[min(52vw,28dvh)] max-w-[1440px] items-center justify-center md:h-[min(60vw,520px)] lg:h-[min(62vh,600px)]">
                {isVideo && videoSrc ? (
                  <video
                    key={videoSrc}
                    src={videoSrc}
                    poster={videoMeta?.poster || undefined}
                    controls
                    playsInline
                    preload="metadata"
                    className="size-full bg-ink object-contain"
                    aria-label={product.name.ar}
                  />
                ) : (
                  <ProductArt
                    product={product}
                    index={index}
                    iconClass="size-24 sm:size-32 md:size-44"
                    fit="cover"
                    className="aspect-auto size-full"
                  />
                )}
              </div>
              <div className="pointer-events-none absolute inset-s-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1.5 sm:inset-s-4 sm:top-4">
                <AvailabilityBadge value={product.availability} />
                {product.featured && (
                  <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground shadow-sm">
                    {t("product.featuredTag")}
                  </span>
                )}
                {product.isNew && (
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold shadow-sm">
                    {t("product.newTag")}
                  </span>
                )}
              </div>
              {total > 1 && (
                <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
                  <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border bg-surface/90 px-2 py-1.5 backdrop-blur-sm">
                    {Array.from({ length: total }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => goTo(i)}
                        aria-label={
                          i === images.length
                            ? t("media.video")
                            : `${t("product.gallery")} ${i + 1}`
                        }
                        aria-current={i === index}
                        className={cn(
                          "h-1.5 rounded-full transition-all",
                          i === index
                            ? "w-5 bg-foreground"
                            : "w-1.5 bg-foreground/25 hover:bg-foreground/45",
                        )}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {total > 1 && (
              <div className="fikra-pdp-thumbs no-scrollbar mx-auto mt-2 flex max-w-7xl items-center justify-center gap-2 overflow-x-auto px-4 sm:mt-3 sm:gap-2.5 sm:px-0 lg:mx-0 lg:justify-start">
                {images.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`${t("product.gallery")} ${i + 1}`}
                    aria-current={i === index}
                    className={cn(
                      "size-12 shrink-0 overflow-hidden rounded-xl border-2 transition sm:size-16 lg:size-20 lg:rounded-2xl",
                      i === index
                        ? "border-primary"
                        : "border-transparent opacity-70 hover:opacity-100",
                    )}
                  >
                    <ProductArt product={product} index={i} iconClass="size-5 sm:size-7" />
                  </button>
                ))}
                {videoSrc && (
                  <button
                    type="button"
                    onClick={() => setIndex(images.length)}
                    aria-label={t("media.video")}
                    aria-current={isVideo}
                    className={cn(
                      "relative size-12 shrink-0 overflow-hidden rounded-xl border-2 bg-ink transition sm:size-16 lg:size-20 lg:rounded-2xl",
                      isVideo
                        ? "border-primary"
                        : "border-transparent opacity-70 hover:opacity-100",
                    )}
                  >
                    {videoMeta?.poster ? (
                      <img src={videoMeta.poster} alt="" className="size-full object-cover" />
                    ) : (
                      <video
                        src={`${videoSrc}#t=0.1`}
                        muted
                        playsInline
                        preload="metadata"
                        className="size-full object-cover"
                        aria-hidden
                        tabIndex={-1}
                      />
                    )}
                    <span className="pointer-events-none absolute inset-0 grid place-items-center bg-ink/30">
                      <span className="grid size-6 place-items-center rounded-full bg-white/90 text-ink sm:size-8">
                        <Play className="size-3.5 rtl:rotate-180 sm:size-4" aria-hidden />
                      </span>
                    </span>
                    {videoMeta && videoMeta.duration > 0 && (
                      <span className="pointer-events-none absolute bottom-1 inset-e-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white ltr-iso">
                        {formatDuration(videoMeta.duration)}
                      </span>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        <div className="relative z-10 mx-auto mt-2 max-w-2xl min-h-0 shrink rounded-t-3xl bg-background px-4 pt-3 sm:mt-8 lg:mx-0 lg:mt-0 lg:max-w-none lg:rounded-none lg:px-0 lg:pt-0">
          <section className="grid content-start gap-3 lg:gap-5">
            <h1 className="text-xl font-black leading-tight sm:text-2xl md:text-3xl lg:text-[2.1rem]">
              {product.name.ar}
            </h1>
            <div className="flex items-start justify-between gap-3">
              <PriceBlock product={product} large stacked qty={qty} currency={viewCurrency} />
              <CurrencySwitch value={viewCurrency} onChange={setViewCurrency} />
            </div>
            <WholesalePrices product={product} currency={viewCurrency} />

            {description && (
              <div className="rounded-2xl border bg-surface-muted/50 px-3 py-2 lg:rounded-3xl lg:px-4 lg:py-3">
                <p
                  className={cn(
                    "whitespace-pre-line text-sm leading-relaxed text-muted-foreground",
                    longDescription && !descOpen && "line-clamp-2",
                  )}
                >
                  {description}
                </p>
                {longDescription && (
                  <button
                    type="button"
                    onClick={() => setDescOpen((open) => !open)}
                    className="mt-1 text-xs font-bold text-primary"
                  >
                    {descOpen ? t("product.readLess") : t("product.readMore")}
                  </button>
                )}
              </div>
            )}

            {colors.length > 0 && (
              <div className="flex items-center gap-2 max-sm:pe-16">
                <span className="shrink-0 text-sm font-bold">{t("product.color")}</span>
                <Popover open={colorOpen} onOpenChange={setColorOpen}>
                  <PopoverTrigger
                    aria-label={t("product.color")}
                    className="inline-flex h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border bg-surface px-3 text-sm font-bold shadow-none hover:bg-muted sm:max-w-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {selectedColor && (
                        <span
                          aria-hidden
                          className="size-6 shrink-0 overflow-hidden rounded-full border"
                          style={selectedColor.hex ? { background: selectedColor.hex } : undefined}
                        >
                          {!selectedColor.hex && (
                            <span className="grid size-full place-items-center bg-secondary text-[10px] text-foreground">
                              {selectedColor.name.slice(0, 1)}
                            </span>
                          )}
                        </span>
                      )}
                      <span className="truncate">{selectedColor?.name}</span>
                    </span>
                    <ChevronDown className="size-4 shrink-0 opacity-50" aria-hidden />
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-64 rounded-2xl p-1.5">
                    <div
                      role="radiogroup"
                      aria-label={t("product.color")}
                      className="grid max-h-72 gap-1 overflow-y-auto"
                    >
                      {colors.map((color) => {
                        const active = color.id === selectedColorId;
                        return (
                          <button
                            key={color.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => {
                              selectColor(color);
                              setColorOpen(false);
                            }}
                            className={cn(
                              "flex w-full items-center gap-2.5 rounded-xl border px-2 py-1.5 text-start transition",
                              active
                                ? "border-primary bg-accent/40"
                                : "border-transparent hover:bg-muted",
                            )}
                          >
                            <span
                              aria-hidden
                              className="size-5 shrink-0 overflow-hidden rounded-full border"
                              style={color.hex ? { background: color.hex } : undefined}
                            >
                              {!color.hex && (
                                <span className="grid size-full place-items-center bg-secondary text-[9px] font-black text-foreground">
                                  {color.name.slice(0, 1)}
                                </span>
                              )}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-sm font-bold">
                              {color.name}
                            </span>
                            {active && (
                              <Check
                                className="size-4 shrink-0 text-primary"
                                strokeWidth={3}
                                aria-hidden
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            )}

            <div className="flex items-center gap-2 max-sm:pe-16">
              <span className="text-sm font-bold">{t("product.quantity")}</span>
              <QtyStepper value={qty} onChange={setQty} />
            </div>

            <button
              type="button"
              disabled={soldOut || !app.canOrder}
              onClick={() => {
                app.addToCart(product.id, qty, selectedColorId);
                toast.success(t("product.added"), {
                  description: selectedColor
                    ? `${product.name.ar} — ${selectedColor.name}`
                    : product.name.ar,
                });
              }}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-primary px-3 text-[13px] font-extrabold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground max-sm:w-[calc(100%-4rem)] sm:min-h-12 sm:gap-2 sm:px-5 sm:text-sm lg:min-h-13 lg:text-[15px]"
            >
              <ShoppingBag className="size-4 shrink-0 sm:size-5" aria-hidden />
              {soldOut ? t("status.soldout") : t("product.addToCart")}
            </button>

            {soldOut && (
              <p
                role="status"
                className="rounded-2xl bg-warning-soft p-3 text-xs font-bold text-warning max-sm:me-16"
              >
                {t("product.soldOutBody")}
              </p>
            )}

            <div
              className={cn(
                "fixed inset-e-3 z-40 flex w-14 flex-col items-center gap-2 sm:hidden",
                app.settings.floatingWhatsapp
                  ? "bottom-[calc(9rem+env(safe-area-inset-bottom))]"
                  : "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]",
              )}
            >
              <button
                type="button"
                onClick={() => {
                  app.toggleFavorite(product.id);
                  toast.success(fav ? t("common.remove") : t("product.favorited"));
                }}
                aria-pressed={fav}
                aria-label={fav ? t("product.favorited") : t("product.favorite")}
                className="grid size-11 place-items-center rounded-full border bg-surface text-foreground shadow-sm hover:bg-muted"
              >
                <Heart className={cn("size-6", fav && "fill-danger text-danger")} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => void share()}
                aria-label={t("product.share")}
                className="grid size-11 place-items-center rounded-full border bg-surface text-foreground shadow-sm hover:bg-muted"
              >
                <Share2 className="size-6" aria-hidden />
              </button>
            </div>

            <div className="hidden grid-cols-2 gap-2 sm:grid">
              <button
                type="button"
                onClick={() => {
                  app.toggleFavorite(product.id);
                  toast.success(fav ? t("common.remove") : t("product.favorited"));
                }}
                aria-pressed={fav}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border bg-surface px-3 text-xs font-bold hover:bg-muted sm:text-sm"
              >
                <Heart className={cn("size-4", fav && "fill-danger text-danger")} aria-hidden />
                {fav ? t("product.favorited") : t("product.favorite")}
              </button>
              <button
                type="button"
                onClick={() => void share()}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border bg-surface px-3 text-xs font-bold hover:bg-muted sm:text-sm"
              >
                <Share2 className="size-4" aria-hidden />
                {t("product.share")}
              </button>
            </div>
          </section>
        </div>
      </div>

      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="max-w-3xl overflow-hidden p-0">
          <DialogTitle className="sr-only">{product.name.ar}</DialogTitle>
          <ProductArt
            product={product}
            index={index}
            iconClass="size-40 md:size-64"
            fit="cover"
            className="rounded-none"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
