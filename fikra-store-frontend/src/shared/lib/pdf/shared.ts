/** Page size, colors, and the drawing helpers both PDF builders share. */

/* ---------- page geometry ---------- */

export const DOC_W = 780; // document width in CSS px
export const MM_W = 186; // printed width in mm (A4 210 - 2 * 12)
export const PX_MM = MM_W / DOC_W;
export const PAGE_H = 297;
export const MARGIN_TOP = 12;
export const MARGIN_BOTTOM = 18;
export const SCALE = 2;
/** Product image box in CSS px: 3x the old 34px size, so images stay clear in the PDF. */
export const IMG = 102;

export const INK = "#1d2825";
export const MUTED = "#5c6a60";
export const BORDER = "#e4e8dc";
export const HEAD_BG = "#f0f2e8";
export const ZEBRA = "#fafbf5";

export const FONT = '"IBM Plex Sans Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';

export const TONES = {
  success: { bg: "#e1f2e8", fg: "#267c5b" },
  warning: { bg: "#f8edcf", fg: "#986119" },
  danger: { bg: "#fae7e4", fg: "#b74d45" },
  muted: { bg: "#f0f2e8", fg: "#5c6a60" },
} as const;

export const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");


export const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export async function settleImages(root: HTMLElement) {
  const images = Array.from(root.querySelectorAll("img"));
  await Promise.all(
    images.map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }
          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
          window.setTimeout(() => resolve(), 8000);
        }),
    ),
  );
}

/** Footer strip drawn on a canvas so Arabic shaping stays correct. */
export function footerCanvas(input: {
  start: string;
  end: string;
  dir: "rtl" | "ltr";
}): HTMLCanvasElement {
  const width = DOC_W * SCALE;
  const height = 34 * SCALE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(width, 6);
  ctx.stroke();
  ctx.font = `600 ${10 * SCALE}px ${FONT}`;
  ctx.fillStyle = MUTED;
  ctx.textBaseline = "middle";
  const y = 20 * SCALE;
  const rtl = input.dir === "rtl";
  ctx.textAlign = rtl ? "right" : "left";
  ctx.fillText(input.start, rtl ? width : 0, y);
  ctx.textAlign = rtl ? "left" : "right";
  ctx.fillText(input.end, rtl ? 0 : width, y);
  return canvas;
}

