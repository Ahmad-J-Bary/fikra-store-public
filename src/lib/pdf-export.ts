import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

/**
 * Builds a real PDF file in the browser from a styled table, so the export
 * never goes through the browser print dialog (no page URL, no date header)
 * and the row thumbnails appear in the file.
 */

export type PdfCell =
  | {
      kind: "product";
      name: string;
      sub?: string | undefined;
      image?: string | undefined;
      hue: number;
      hue2: number;
    }
  | {
      kind: "image";
      image?: string | undefined;
      hue: number;
      hue2: number;
    }
  | { kind: "pill"; text: string; tone: "success" | "warning" | "danger" | "muted" }
  | { kind: "text"; text: string; muted?: boolean; mono?: boolean }
  | { kind: "strong"; text: string }
  | { kind: "center"; text: string; muted?: boolean };

export interface PdfTableInput {
  title: string;
  dir: "rtl" | "ltr";
  head: string[];
  rows: PdfCell[][];
  /** Page label, e.g. "صفحة 1 من 3". */
  pageLabel: (page: number, total: number) => string;
  /** Rows that could not fit on any page were left out; this text says so. */
  fileName: string;
}

/* ---------- page geometry ---------- */

const DOC_W = 780; // document width in CSS px
const MM_W = 186; // printed width in mm (A4 210 - 2 * 12)
const PX_MM = MM_W / DOC_W;
const PAGE_H = 297;
const MARGIN_TOP = 12;
const MARGIN_BOTTOM = 18;
const SCALE = 2;

const INK = "#1d2825";
const MUTED = "#5c6a60";
const BORDER = "#e4e8dc";
const HEAD_BG = "#f0f2e8";
const ZEBRA = "#fafbf5";

const FONT = '"IBM Plex Sans Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';

const TONES = {
  success: { bg: "#e1f2e8", fg: "#267c5b" },
  warning: { bg: "#f8edcf", fg: "#986119" },
  danger: { bg: "#fae7e4", fg: "#b74d45" },
  muted: { bg: "#f0f2e8", fg: "#5c6a60" },
} as const;

const esc = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ---------- markup ---------- */

function cellHtml(cell: PdfCell): string {
  switch (cell.kind) {
    case "product": {
      const art = `linear-gradient(140deg, hsl(${cell.hue} 52% 90%), hsl(${cell.hue2} 42% 82%))`;
      const image = cell.image
        ? `<img src="${esc(cell.image)}" crossorigin="anonymous" alt="" style="width:34px;height:34px;display:block;object-fit:cover" />`
        : "";
      return `<div style="display:flex;align-items:center;gap:9px;min-width:0">
<div style="flex:0 0 auto;width:34px;height:34px;border-radius:9px;overflow:hidden;background:${art}">${image}</div>
<div style="min-width:0">
<div style="font-weight:700;font-size:11px;line-height:1.35;color:${INK}">${esc(cell.name)}</div>
${cell.sub ? `<div style="font-size:8.5px;color:${MUTED};direction:ltr;margin-top:1px">${esc(cell.sub)}</div>` : ""}
</div>
</div>`;
    }
    case "image": {
      const art = `linear-gradient(140deg, hsl(${cell.hue} 52% 90%), hsl(${cell.hue2} 42% 82%))`;
      const image = cell.image
        ? `<img src="${esc(cell.image)}" crossorigin="anonymous" alt="" style="width:34px;height:34px;display:block;object-fit:cover" />`
        : "";
      return `<div style="width:34px;height:34px;border-radius:9px;overflow:hidden;background:${art}">${image}</div>`;
    }
    case "pill": {
      const tone = TONES[cell.tone];
      return `<span style="display:inline-block;border-radius:999px;padding:2px 9px;font-size:9px;font-weight:700;white-space:nowrap;background:${tone.bg};color:${tone.fg}">${esc(cell.text)}</span>`;
    }
    case "text":
      return `<span style="font-size:10px;color:${cell.muted === false ? INK : MUTED};${cell.mono ? "font-family:ui-monospace,Consolas,monospace;direction:ltr;letter-spacing:-0.2px;" : ""}">${esc(cell.text)}</span>`;
    case "strong":
      return `<span style="font-size:11px;font-weight:700;color:${INK}">${esc(cell.text)}</span>`;
    case "center":
      return `<div style="text-align:center;font-size:11px;font-weight:${cell.muted ? 400 : 700};color:${cell.muted ? MUTED : INK}">${esc(cell.text)}</div>`;
  }
}

function tableHtml(head: string[], rows: PdfCell[][]): string {
  const th = head
    .map(
      (label) =>
        `<th style="background:${HEAD_BG};color:${MUTED};font-size:9.5px;font-weight:700;padding:9px 8px;text-align:start;white-space:nowrap;border-bottom:1px solid ${BORDER}">${esc(label)}</th>`,
    )
    .join("");
  const body = rows
    .map(
      (row, index) =>
        `<tr style="background:${index % 2 === 1 ? ZEBRA : "#ffffff"}">${row
          .map(
            (cell) =>
              `<td style="padding:7px 8px;vertical-align:middle;border-top:${index === 0 ? "0" : `1px solid #eef1e7`}">${cellHtml(cell)}</td>`,
          )
          .join("")}</tr>`,
    )
    .join("");
  return `<div style="border:1px solid ${BORDER};border-radius:14px;overflow:hidden;background:#fff">
<table style="width:100%;border-collapse:collapse;table-layout:auto">
<thead><tr>${th}</tr></thead>
<tbody>${body}</tbody>
</table></div>`;
}

function headBlockHtml(input: PdfTableInput): string {
  return `<div data-pdf-head style="margin-bottom:12px">
<div style="font-size:19px;font-weight:700;color:${INK}">${esc(input.title)}</div>
</div>`;
}

function continuationHeadHtml(input: PdfTableInput): string {
  return `<div data-pdf-head style="margin-bottom:9px;padding-bottom:7px;border-bottom:1px solid ${BORDER}">
<span style="font-size:11px;font-weight:700;color:${INK}">${esc(input.title)}</span>
</div>`;
}

/* ---------- helpers ---------- */

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

async function settleImages(root: HTMLElement) {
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
function footerCanvas(input: {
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

/* ---------- export ---------- */

export async function exportTablePdf(input: PdfTableInput): Promise<void> {
  if (input.rows.length === 0) return;

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = `position:fixed;top:0;left:-20000px;width:${DOC_W}px;padding:0;margin:0;background:#ffffff;color:${INK};font-family:${FONT};box-sizing:border-box;z-index:-1;pointer-events:none;`;
  host.setAttribute("dir", input.dir);
  document.body.appendChild(host);

  const page = (markup: string) =>
    `<div style="width:${DOC_W}px;background:#ffffff;box-sizing:border-box">${markup}</div>`;

  try {
    await document.fonts.ready;

    // 1. Measure the header, the table head and every row height.
    host.innerHTML = page(headBlockHtml(input) + tableHtml(input.head, input.rows));
    await settleImages(host);
    await wait(30);

    const firstHead = host.querySelector<HTMLElement>("[data-pdf-head]");
    const firstHeadH = firstHead?.offsetHeight ?? 0;
    const theadH = host.querySelector("thead")?.getBoundingClientRect().height ?? 0;
    const rowHeights = Array.from(host.querySelectorAll("tbody tr")).map(
      (row) => row.getBoundingClientRect().height,
    );

    host.innerHTML = page(
      continuationHeadHtml(input) + tableHtml(input.head, input.rows.slice(0, 1)),
    );
    const nextHeadH = host.querySelector<HTMLElement>("[data-pdf-head]")?.offsetHeight ?? 0;

    // 2. Split the rows into pages at row boundaries.
    const usablePx = (PAGE_H - MARGIN_TOP - MARGIN_BOTTOM) / PX_MM;
    const pages: number[][] = [];
    let current: number[] = [];
    let used = firstHeadH + theadH;

    rowHeights.forEach((height, index) => {
      const limit = usablePx - 2; // small safety gap
      if (current.length > 0 && used + height > limit) {
        pages.push(current);
        current = [];
        used = nextHeadH + theadH;
      }
      current.push(index);
      used += height;
    });
    if (current.length > 0) pages.push(current);
    if (pages.length === 0) return;

    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });

    // 3. Render one page at a time and place it in the PDF.
    for (let index = 0; index < pages.length; index += 1) {
      const rows = pages[index]!.map((rowIndex) => input.rows[rowIndex]!);
      const header = index === 0 ? headBlockHtml(input) : continuationHeadHtml(input);
      host.innerHTML = page(header + tableHtml(input.head, rows));
      await settleImages(host);
      await wait(20);

      const element = host.firstElementChild as HTMLElement;
      const canvas = await html2canvas(element, {
        scale: SCALE,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
        imageTimeout: 12000,
      });

      if (index > 0) doc.addPage("a4", "portrait");
      const drawH = (canvas.height * MM_W) / canvas.width;
      doc.addImage(
        canvas.toDataURL("image/jpeg", 0.94),
        "JPEG",
        12,
        MARGIN_TOP,
        MM_W,
        Math.min(drawH, PAGE_H - MARGIN_TOP - MARGIN_BOTTOM),
        undefined,
        "FAST",
      );

      const footer = footerCanvas({
        start: input.title,
        end: input.pageLabel(index + 1, pages.length),
        dir: input.dir,
      });
      const footerW = MM_W;
      const footerH = (footer.height * footerW) / footer.width;
      doc.addImage(
        footer.toDataURL("image/png"),
        "PNG",
        12,
        PAGE_H - MARGIN_BOTTOM + 4,
        footerW,
        footerH,
        undefined,
        "FAST",
      );
    }

    doc.save(input.fileName);
  } finally {
    host.remove();
  }
}
