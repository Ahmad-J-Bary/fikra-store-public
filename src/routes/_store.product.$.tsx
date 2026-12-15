import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  MessageCircle,
  Play,
  Share2,
  ShoppingBag,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { mediaUrl } from "@/lib/api";
import { waLink } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  AvailabilityBadge,
  EmptyState,
  PriceBlock,
  QtyStepper,
  WholesalePrices,
} from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
  const touchX = useRef<number | null>(null);
  const videoSrc = mediaUrl(product?.videoUrl);
  const videoMeta = useVideoMeta(videoSrc);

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

  // Real photos first. The hue placeholders are only for products without a photo.
  const images = product.images?.length ? product.images : product.hues;
  const hasVideo = Boolean(videoSrc);
  const isVideo = hasVideo && index === images.length;
  const total = images.length + (hasVideo ? 1 : 0);
  const soldOut = product.availability === "soldout";
  const fav = app.favorites.includes(product.id);
  const productUrl =
    typeof window === "undefined" ? "" : `${window.location.origin}/product/${product.slug}`;
  const waMessage = `${t("product.whatsappMessage")} ${product.name[app.lang]} — ${productUrl} — ${t("common.quantity")}: ${qty}`;

  const next = (dir: 1 | -1) => setIndex((i) => (i + dir + total) % total);

  const share = async () => {
    const url = productUrl;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name[app.lang], url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success(t("product.linkCopied"));
    } catch {
      toast.error(t("common.error"));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 pb-24 lg:pb-8">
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
        <span className="line-clamp-1 font-bold text-foreground">{product.name[app.lang]}</span>
      </nav>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10">
        <section aria-label={t("product.gallery")}>
          <div
            className="relative overflow-hidden rounded-[1.75rem] border bg-card"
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
                aria-label={product.name[app.lang]}
              />
            ) : (
              <ProductArt
                product={product}
                index={index}
                iconClass="size-28 md:size-40"
                className="rounded-none"
              />
            )}
            {soldOut && (
              <span className="absolute start-3 top-3 rounded-full bg-ink px-3 py-1 text-xs font-black text-ink-foreground">
                {t("status.soldout")}
              </span>
            )}
            {!isVideo && (
              <button
                type="button"
                onClick={() => setZoom(true)}
                aria-label={t("product.zoom")}
                className="absolute end-3 top-3 grid size-11 place-items-center rounded-full border bg-surface/90 backdrop-blur transition hover:bg-surface"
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
                  className="absolute start-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border bg-surface/90 backdrop-blur transition hover:bg-surface"
                >
                  <ChevronRight className="size-4 rtl:hidden" aria-hidden />
                  <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => next(1)}
                  aria-label={t("common.next")}
                  className="absolute end-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border bg-surface/90 backdrop-blur transition hover:bg-surface"
                >
                  <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
                  <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
                </button>
              </>
            )}
          </div>

          {total > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`${t("product.gallery")} ${i + 1}`}
                  aria-current={i === index}
                  className={cn(
                    "size-20 shrink-0 overflow-hidden rounded-2xl border-2 transition",
                    i === index
                      ? "border-primary"
                      : "border-transparent opacity-75 hover:opacity-100",
                  )}
                >
                  <ProductArt product={product} index={i} iconClass="size-6" />
                </button>
              ))}
              {videoSrc && (
                <button
                  type="button"
                  onClick={() => setIndex(images.length)}
                  aria-label={t("media.video")}
                  aria-current={isVideo}
                  className={cn(
                    "relative size-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-ink transition",
                    isVideo
                      ? "border-primary"
                      : "border-transparent opacity-75 hover:opacity-100",
                  )}
                >
                  {videoMeta?.poster ? (
                    <img
                      src={videoMeta.poster}
                      alt=""
                      className="size-full object-cover"
                    />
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
                    <span className="pointer-events-none absolute bottom-1 end-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold text-white ltr-iso">
                      {formatDuration(videoMeta.duration)}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}
        </section>

        <section className="grid content-start gap-4">
          <div className="flex flex-wrap items-center gap-2">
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

          <h1 className="text-2xl font-black leading-tight md:text-3xl">
            {product.name[app.lang]}
          </h1>
          <PriceBlock product={product} large qty={qty} />
          <WholesalePrices product={product} />
          <p className="text-sm text-muted-foreground">{product.description[app.lang]}</p>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold">{t("product.quantity")}</span>
            <QtyStepper value={qty} onChange={setQty} max={app.maxQty} />
          </div>

          {Number.isFinite(app.maxQty) && (
            <p className="text-xs text-muted-foreground">
              {t("product.qtyLimit", { n: app.maxQty })}
            </p>
          )}

          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <button
              type="button"
              disabled={soldOut || !app.canOrder}
              onClick={() => {
                app.addToCart(product.id, qty);
                toast.success(t("product.added"), { description: product.name[app.lang] });
              }}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-5 font-extrabold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
            >
              <ShoppingBag className="size-5" aria-hidden />
              {soldOut ? t("status.soldout") : t("product.addToCart")}
            </button>
            <a
              href={waLink(waMessage)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-success bg-success-soft px-5 font-extrabold text-success"
            >
              <MessageCircle className="size-5" aria-hidden />
              {soldOut ? t("product.askWhatsapp") : t("product.orderWhatsapp")}
            </a>
          </div>

          {soldOut && (
            <p
              role="status"
              className="rounded-2xl bg-warning-soft p-3 text-xs font-bold text-warning"
            >
              {t("product.soldOutBody")}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                app.toggleFavorite(product.id);
                toast.success(fav ? t("common.remove") : t("product.favorited"));
              }}
              aria-pressed={fav}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-3 text-sm font-bold hover:bg-muted"
            >
              <Heart className={cn("size-4", fav && "fill-danger text-danger")} aria-hidden />
              {fav ? t("product.favorited") : t("product.favorite")}
            </button>
            <button
              type="button"
              onClick={() => void share()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-3 text-sm font-bold hover:bg-muted"
            >
              <Share2 className="size-4" aria-hidden />
              {t("product.share")}
            </button>
          </div>

          <Tabs defaultValue="description">
            <TabsList className="w-full">
              <TabsTrigger value="description" className="flex-1">
                {t("product.description")}
              </TabsTrigger>
              <TabsTrigger value="details" className="flex-1">
                {t("product.details")}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="description" className="text-sm text-muted-foreground">
              {product.description[app.lang]}
            </TabsContent>
            <TabsContent value="details" className="text-sm text-muted-foreground">
              {product.details[app.lang]}
            </TabsContent>
          </Tabs>

          <Link
            to="/shop"
            search={{ cat: product.category }}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-secondary px-3 py-2 text-xs font-bold hover:bg-accent"
          >
            {t("product.categoryLink")}: {app.categoryName(product.category)}
            <ChevronLeft className="size-3.5" aria-hidden />
          </Link>
        </section>
      </div>

      {/* sticky mobile action bar */}
      <div className="fixed inset-x-0 bottom-[52px] z-30 flex items-center gap-2 border-t bg-background/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 text-xs font-bold">{product.name[app.lang]}</p>
          <PriceBlock product={product} qty={qty} />
        </div>
        <button
          type="button"
          disabled={soldOut || !app.canOrder}
          onClick={() => {
            app.addToCart(product.id, qty);
            toast.success(t("product.added"));
          }}
          className="min-h-11 shrink-0 rounded-xl bg-primary px-4 text-sm font-extrabold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground"
        >
          {soldOut ? t("status.soldout") : t("product.addToCart")}
        </button>
      </div>

      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="max-w-3xl overflow-hidden p-0">
          <DialogTitle className="sr-only">{product.name[app.lang]}</DialogTitle>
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
