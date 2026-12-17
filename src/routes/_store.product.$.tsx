import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  Play,
  Share2,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  AvailabilityBadge,
  EmptyState,
  PriceBlock,
  QtyStepper,
  WholesalePrices,
} from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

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
  const touchX = useRef<number | null>(null);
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
    // Only reset when another product opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    <div className="mx-auto max-w-7xl px-4 pt-3 pb-24 sm:pt-5 lg:pb-8">
      <nav
        aria-label={t("content.home")}
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link to="/shop" className="hover:text-foreground">
          {t("store.catalog")}
        </Link>
        {product.category && (
          <>
            <ChevronLeft className="size-3.5" aria-hidden />
            <Link to="/shop" search={{ cat: product.category }} className="hover:text-foreground">
              {app.categoryName(product.category)}
            </Link>
          </>
        )}
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="line-clamp-1 font-bold text-foreground">{product.name.ar}</span>
      </nav>

      <div className="mt-3 grid gap-4 sm:mt-4 sm:gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-8">
        <section aria-label={t("product.gallery")}>
          <div
            className="relative overflow-hidden rounded-3xl border bg-card sm:rounded-4xl"
            onTouchStart={(event) => {
              touchX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              if (touchX.current == null) return;
              const delta = (event.changedTouches[0]?.clientX ?? 0) - touchX.current;
              if (Math.abs(delta) > 40) next(delta * (app.isRtl ? -1 : 1) < 0 ? 1 : -1);
              touchX.current = null;
            }}
          >
            {isVideo && videoSrc ? (
              <video
                key={videoSrc}
                src={videoSrc}
                poster={videoMeta?.poster || undefined}
                controls
                playsInline
                preload="metadata"
                className="aspect-square w-full bg-ink object-contain"
                aria-label={product.name.ar}
              />
            ) : (
              <ProductArt
                product={product}
                index={index}
                iconClass="size-24 sm:size-28 md:size-40"
                className="rounded-none"
              />
            )}
            {soldOut && (
              <span className="absolute inset-s-3 top-3 rounded-full bg-ink px-3 py-1 text-xs font-black text-ink-foreground">
                {t("status.soldout")}
              </span>
            )}
            {!isVideo && (
              <button
                type="button"
                onClick={() => setZoom(true)}
                aria-label={t("product.zoom")}
                className="absolute inset-e-3 top-3 grid size-10 place-items-center rounded-full border bg-surface/90 backdrop-blur transition hover:bg-surface sm:size-11"
              >
                <Maximize2 className="size-4" aria-hidden />
              </button>
            )}
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => next(-1)}
                  aria-label={t("common.previous")}
                  className="absolute inset-s-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border bg-surface/90 backdrop-blur transition hover:bg-surface sm:size-10"
                >
                  <ChevronRight className="size-4 rtl:hidden" aria-hidden />
                  <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => next(1)}
                  aria-label={t("common.next")}
                  className="absolute inset-e-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full border bg-surface/90 backdrop-blur transition hover:bg-surface sm:size-10"
                >
                  <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
                  <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
                </button>
              </>
            )}
          </div>

          {total > 1 && (
            <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar sm:mt-3 sm:gap-2">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`${t("product.gallery")} ${i + 1}`}
                  aria-current={i === index}
                  className={cn(
                    "size-14 shrink-0 overflow-hidden rounded-xl border-2 transition sm:size-16 md:size-20 md:rounded-2xl",
                    i === index
                      ? "border-primary"
                      : "border-transparent opacity-75 hover:opacity-100",
                  )}
                >
                  <ProductArt product={product} index={i} iconClass="size-5 sm:size-6" />
                </button>
              ))}
              {videoSrc && (
                <button
                  type="button"
                  onClick={() => setIndex(images.length)}
                  aria-label={t("media.video")}
                  aria-current={isVideo}
                  className={cn(
                    "relative size-14 shrink-0 overflow-hidden rounded-xl border-2 bg-ink transition sm:size-16 md:size-20 md:rounded-2xl",
                    isVideo ? "border-primary" : "border-transparent opacity-75 hover:opacity-100",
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
                    <span className="grid size-8 place-items-center rounded-full bg-white/90 text-ink">
                      <Play className="size-4 rtl:rotate-180" aria-hidden />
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
        </section>

        <section className="grid content-start gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <AvailabilityBadge value={product.availability} />
            {product.featured && (
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground">
                {t("product.featuredTag")}
              </span>
            )}
            {product.isNew && (
              <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold">
                {t("product.newTag")}
              </span>
            )}
          </div>

          <h1 className="text-xl font-black leading-tight sm:text-2xl md:text-3xl">
            {product.name.ar}
          </h1>
          <PriceBlock product={product} large qty={qty} />
          <WholesalePrices product={product} />

          {description && (
            <div className="rounded-2xl border bg-surface-muted/50 px-3 py-2">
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
            <div className="flex items-center gap-2">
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
                        style={
                          selectedColor.image ? undefined : { background: selectedColor.hex }
                        }
                      >
                        {selectedColor.image ? (
                          <img
                            src={mediaUrl(selectedColor.image)}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : !selectedColor.hex ? (
                          <span className="grid size-full place-items-center bg-secondary text-[10px] text-foreground">
                            {selectedColor.name.slice(0, 1)}
                          </span>
                        ) : null}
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
                      const src = mediaUrl(color.image);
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
                            style={{ background: color.hex }}
                          >
                            {!color.hex && color.image && (
                              <img
                                src={mediaUrl(color.image)}
                                alt=""
                                className="size-full object-cover"
                              />
                            )}
                            {!color.hex && !color.image && (
                              <span className="grid size-full place-items-center bg-secondary text-[9px] font-black text-foreground">
                                {color.name.slice(0, 1)}
                              </span>
                            )}
                          </span>
                          {src && (
                            <img
                              src={src}
                              alt={color.name}
                              loading="lazy"
                              className="size-9 shrink-0 rounded-lg border object-cover"
                            />
                          )}
                          <span className="min-w-0 flex-1 truncate text-sm font-bold">
                            {color.name}
                          </span>
                          {active && (
                            <Check className="size-4 shrink-0 text-primary" strokeWidth={3} aria-hidden />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold">{t("product.quantity")}</span>
            <QtyStepper value={qty} onChange={setQty} />
          </div>

          <div className="grid grid-cols-2 gap-2">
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
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-primary px-3 text-[13px] font-extrabold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground sm:min-h-12 sm:gap-2 sm:px-5 sm:text-sm"
            >
              <ShoppingBag className="size-4 shrink-0 sm:size-5" aria-hidden />
              {soldOut ? t("status.soldout") : t("product.addToCart")}
            </button>
            <Link
              to="/cart"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 border-primary bg-surface px-3 text-[13px] font-extrabold text-primary transition hover:bg-primary hover:text-primary-foreground sm:min-h-12 sm:gap-2 sm:px-5 sm:text-sm"
            >
              <ShoppingCart className="size-4 shrink-0 sm:size-5" aria-hidden />
              {t("product.cart")}
            </Link>
          </div>

          {soldOut && (
            <p
              role="status"
              className="rounded-2xl bg-warning-soft p-3 text-xs font-bold text-warning"
            >
              {t("product.soldOutBody")}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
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

          <Link
            to="/shop"
            search={{ cat: product.category }}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-secondary px-3 py-1.5 text-xs font-bold hover:bg-accent"
          >
            {t("product.categoryLink")}: {app.categoryName(product.category)}
            <ChevronLeft className="size-3.5" aria-hidden />
          </Link>
        </section>
      </div>

      {/* sticky mobile action bar */}
      <div className="fixed inset-x-0 bottom-13 z-30 flex items-center gap-2 border-t bg-background/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 text-xs font-bold">{product.name.ar}</p>
          <PriceBlock product={product} qty={qty} />
        </div>
        <Link
          to="/cart"
          aria-label={t("product.cart")}
          className="grid size-11 shrink-0 place-items-center rounded-xl border-2 border-primary bg-surface text-primary"
        >
          <ShoppingCart className="size-5" aria-hidden />
        </Link>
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
          className="min-h-11 shrink-0 rounded-xl bg-primary px-4 text-sm font-extrabold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground"
        >
          {soldOut ? t("status.soldout") : t("product.addToCart")}
        </button>
      </div>

      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="max-w-3xl overflow-hidden p-0">
          <DialogTitle className="sr-only">{product.name.ar}</DialogTitle>
          <ProductArt
            product={product}
            index={index}
            iconClass="size-40 md:size-64"
            className="rounded-none"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

/** Reads the video length and grabs one frame to use as its poster. */
function useVideoMeta(src: string | undefined) {
  const [meta, setMeta] = useState<{ duration: number; poster: string } | null>(null);

  useEffect(() => {
    setMeta(null);
    if (!src) return;
    let cancelled = false;
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    const stop = () => {
      video.removeAttribute("src");
      video.load();
    };

    const onMeta = () => {
      if (cancelled) return;
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      setMeta({ duration, poster: "" });
      try {
        video.currentTime = Math.min(0.1, duration > 0 ? duration / 2 : 0);
      } catch {
        stop();
      }
    };

    const onSeek = () => {
      if (cancelled) return;
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 320;
        canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
        setMeta({ duration, poster: canvas.toDataURL("image/jpeg", 0.8) });
      } catch {
        // Keep the duration only when the frame cannot be drawn.
      }
      stop();
    };

    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("seeked", onSeek);
    video.src = src;
    return () => {
      cancelled = true;
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("seeked", onSeek);
      stop();
    };
  }, [src]);

  return meta;
}
