import { Minus, Plus, ExternalLink, MapPin } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { useApp } from "@/shared/lib/app-state";
import { STORE, type MapProvider } from "@/shared/lib/store-config";

const TILE = 256;
const MIN_ZOOM = 14;
/** OpenStreetMap has no street detail for this area past level 17. */
const MAX_ZOOM = 17;

/** Longitude/latitude to world pixels at a given zoom. */
function toWorld(lat: number, lng: number, zoom: number) {
  const size = TILE * 2 ** zoom;
  const x = ((lng + 180) / 360) * size;
  const rad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * size;
  return { x, y };
}

/**
 * A small map with few controls: zoom in, zoom out, open in Google Maps.
 * Tiles come from OpenStreetMap, so no API key is needed.
 */
export function StoreMap({
  provider = "google",
  className,
}: {
  provider?: MapProvider;
  className?: string | undefined;
}) {
  const app = useApp();
  const { t } = app;
  return provider === "openstreetmap" ? (
    <OpenStreetMap className={className} />
  ) : (
    <GoogleMap className={className} />
  );
}

/** The Google embed: the customer zooms and pans with Google's own controls. */
function GoogleMap({ className }: { className?: string | undefined }) {
  const app = useApp();
  const { t } = app;
  return (
    <div className={`relative ${className ?? ""}`}>
      <iframe
        title={t("content.map")}
        src={STORE.location.embedUrl}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        className="size-full rounded-3xl border bg-[#e9e5dc]"
      />
      <a
        href={STORE.location.mapUrl}
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-2 inset-s-2 inline-flex items-center gap-1.5 rounded-full bg-ink/85 px-3 py-1.5 text-[11px] font-extrabold text-ink-foreground backdrop-blur transition hover:bg-ink"
      >
        <ExternalLink className="size-3.5" aria-hidden />
        {t("content.openMap")}
      </a>
    </div>
  );
}

/** Our own tiles: only two zoom buttons and one link in the corner. */
function OpenStreetMap({ className }: { className?: string | undefined }) {
  const app = useApp();
  const { t } = app;
  const [view, setView] = useState(() => ({
    zoom: STORE.location.zoom as number,
    ...toWorld(STORE.location.lat, STORE.location.lng, STORE.location.zoom),
  }));
  const { zoom } = view;
  const center = { x: view.x, y: view.y };
  const [size, setSize] = useState({ width: 400, height: 288 });
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const measure = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (rect.width > 0) setSize({ width: rect.width, height: rect.height });
  }, []);

  const pin = toWorld(STORE.location.lat, STORE.location.lng, zoom);
  const left = center.x - size.width / 2;
  const top = center.y - size.height / 2;

  const tiles = useMemo(() => {
    const count = 2 ** zoom;
    const first = Math.floor(left / TILE);
    const last = Math.floor((left + size.width) / TILE);
    const firstRow = Math.max(0, Math.floor(top / TILE));
    const lastRow = Math.min(count - 1, Math.floor((top + size.height) / TILE));
    const list: { key: string; src: string; x: number; y: number }[] = [];
    for (let row = firstRow; row <= lastRow; row += 1) {
      for (let col = first; col <= last; col += 1) {
        const wrapped = ((col % count) + count) % count;
        list.push({
          key: `${zoom}-${col}-${row}`,
          src: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${row}.png`,
          x: col * TILE - left,
          y: row * TILE - top,
        });
      }
    }
    return list;
  }, [zoom, left, top, size.width, size.height]);

  function changeZoom(delta: number) {
    setView((current) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.zoom + delta));
      if (next === current.zoom) return current;
      // Keep the map centered on the same spot.
      const factor = 2 ** (next - current.zoom);
      return { zoom: next, x: current.x * factor, y: current.y * factor };
    });
  }

  return (
    <div className={`relative overflow-hidden rounded-3xl border bg-[#e9e5dc] ${className ?? ""}`}>
      <div
        ref={measure}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, cx: center.x, cy: center.y };
          setDragging(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          setView((current) => ({
            ...current,
            x: drag.current!.cx - (event.clientX - drag.current!.x),
            y: drag.current!.cy - (event.clientY - drag.current!.y),
          }));
        }}
        onPointerUp={() => {
          drag.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
        className={`absolute inset-0 touch-none select-none ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        role="application"
        aria-label={t("content.map")}
      >
        {tiles.map((tile) => (
          <img
            key={tile.key}
            src={tile.src}
            alt=""
            width={TILE}
            height={TILE}
            draggable={false}
            loading="lazy"
            className="pointer-events-none absolute max-w-none"
            style={{ left: tile.x, top: tile.y }}
          />
        ))}

        <span
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          style={{ left: pin.x - left, top: pin.y - top }}
        >
          <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-lift ring-3 ring-background">
            <MapPin className="size-5" aria-hidden />
          </span>
        </span>
      </div>

      <div className="absolute inset-e-2 top-2 grid overflow-hidden rounded-xl border bg-card shadow-card">
        <button
          type="button"
          onClick={() => changeZoom(1)}
          aria-label={t("content.zoomIn")}
          title={t("content.zoomIn")}
          className="grid size-9 place-items-center border-b hover:bg-muted"
        >
          <Plus className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => changeZoom(-1)}
          aria-label={t("content.zoomOut")}
          title={t("content.zoomOut")}
          className="grid size-9 place-items-center hover:bg-muted"
        >
          <Minus className="size-4" aria-hidden />
        </button>
      </div>

      <a
        href={STORE.location.mapUrl}
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-2 inset-s-2 inline-flex items-center gap-1.5 rounded-full bg-ink/85 px-3 py-1.5 text-[11px] font-extrabold text-ink-foreground backdrop-blur transition hover:bg-ink"
      >
        <ExternalLink className="size-3.5" aria-hidden />
        {t("content.openMap")}
      </a>

      <span className="pointer-events-none absolute bottom-1 inset-e-2 text-[9px] text-muted-foreground">
        © OpenStreetMap
      </span>
    </div>
  );
}
