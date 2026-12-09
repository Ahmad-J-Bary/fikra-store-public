import { createFileRoute, Link } from "@tanstack/react-router";
import { Monitor, Moon, Palette, Save, Smartphone, Sun, Tablet, Undo2 } from "lucide-react";
import { useState } from "react";
import type { CSSProperties } from "react";
import { toast } from "sonner";
import { DEFAULT_THEME, useApp, type Theme } from "@/lib/app-state";
import { contrastRatio, readableOn } from "@/components/kit";
import { PALETTE_KEYS, paletteColors, paletteTokens, storeThemeStyle } from "@/lib/palettes";
import type { Mode, Palette as PaletteName } from "@/lib/palettes";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProductCard } from "@/components/store/ProductCard";
import { BrandMark } from "@/components/store/Chrome";

export const Route = createFileRoute("/admin/appearance")({
  head: () => ({ meta: [{ title: "المظهر | إدارة المتجر" }] }),
  component: AppearancePage,
});

const colorKeys = ["primary", "secondary", "accent", "background", "text"] as const;
const paletteKeys: Record<PaletteName, string> = {
  signature: "appearance.paletteSignature",
  warm: "appearance.paletteWarm",
  forest: "appearance.paletteForest",
};

function Group({
  title,
  children,
  hint,
}: {
  title: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <details open className="group rounded-2xl border bg-card">
      <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-black">
        {title}
        <span className="text-[10px] font-bold text-muted-foreground group-open:hidden">+</span>
        <span className="hidden text-[10px] font-bold text-muted-foreground group-open:inline">
          −
        </span>
      </summary>
      <div className="grid gap-2 px-3 pb-3">
        {hint && <p className="px-1 text-[11px] text-muted-foreground">{hint}</p>}
        {children}
      </div>
    </details>
  );
}

function DraftPreview({
  theme,
  page,
  device,
}: {
  theme: Theme;
  page: "home" | "shop" | "product" | "cart" | "checkout";
  device: "mobile" | "tablet" | "desktop";
}) {
  const app = useApp();
  const { t } = app;
  const products = app.activeProducts.slice(0, 2);
  const width = device === "mobile" ? 360 : device === "tablet" ? 720 : 1000;
  const style = storeThemeStyle(theme) as CSSProperties;

  return (
    <div
      data-mode={theme.mode}
      style={style}
      className="mx-auto overflow-hidden rounded-2xl border bg-background text-foreground shadow-card"
      aria-label={t("appearance.preview")}
    >
      <div style={{ maxWidth: width }} className="mx-auto">
        <div className="flex items-center gap-2 border-b bg-surface px-3 py-2">
          <span className="grid size-8 place-items-center rounded-xl bg-primary text-primary-foreground">
            <BrandMark className="size-4" />
          </span>
          <span className="text-xs font-black">{t("app.name")}</span>
          <span className="ms-auto flex gap-1 overflow-hidden">
            {app.categories.slice(0, 4).map((category) => (
              <span
                key={category.slug}
                className="truncate rounded-full bg-secondary px-2 py-1 text-[9px] font-bold"
              >
                {category.name[app.lang]}
              </span>
            ))}
          </span>
        </div>

        <div className="p-3">
          <p className="mb-2 text-[10px] font-bold text-muted-foreground">
            {t(
              page === "home"
                ? "appearance.pageHome"
                : page === "shop"
                  ? "appearance.pageShop"
                  : page === "product"
                    ? "appearance.pageProduct"
                    : page === "cart"
                      ? "appearance.pageCart"
                      : "appearance.pageCheckout",
            )}
          </p>

          <div className="grid gap-2">
            <div className="flex items-center justify-between rounded-xl border bg-card p-3">
              <div>
                <p className="text-[13px] font-black">{t("home.hero1Title").split("\n")[0]}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{t("home.hero1Body")}</p>
              </div>
              <span className="inline-block rounded-lg bg-primary px-3 py-1.5 text-[10px] font-bold text-primary-foreground">
                {t("home.shopNow")}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {products.map((product) => (
                <div key={product.id} className="pointer-events-none">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppearanceContent() {
  const app = useApp();
  const { t } = app;
  const [draft, setDraft] = useState<Theme>(app.theme);
  const [page, setPage] = useState<"home" | "shop" | "product" | "cart" | "checkout">("home");
  const [device, setDevice] = useState<"mobile" | "tablet" | "desktop">("mobile");

  const dirty = JSON.stringify(draft) !== JSON.stringify(app.theme);
  const patch = (next: Partial<Theme>) => setDraft((prev) => ({ ...prev, ...next }));
  const patchColors = (next: Partial<Theme["colors"]>) =>
    setDraft((prev) => ({ ...prev, colors: { ...prev.colors, ...next } }));

  const textContrast = contrastRatio(draft.colors.text, draft.colors.background);
  const accentContrast = contrastRatio(readableOn(draft.colors.accent), draft.colors.accent);

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <div className="grid content-start gap-2">
          <Group title={t("appearance.palette")} hint={t("appearance.paletteHint")}>
            <div className="grid grid-cols-3 gap-2">
              {PALETTE_KEYS.map((key) => {
                const tokens = paletteTokens(key, draft.mode);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => patch({ palette: key, colors: paletteColors(key, draft.mode) })}
                    aria-pressed={draft.palette === key}
                    className="grid gap-1 rounded-xl border p-1.5 text-[10px] font-bold transition data-[active=true]:border-primary data-[active=true]:bg-accent/30"
                    data-active={draft.palette === key}
                  >
                    <span className="flex h-8 overflow-hidden rounded-md border" aria-hidden>
                      <span style={{ background: tokens.bg }} className="flex-1" />
                      <span style={{ background: tokens.brand }} className="flex-1" />
                      <span style={{ background: tokens.surface3 }} className="flex-1" />
                    </span>
                    {t(paletteKeys[key])}
                  </button>
                );
              })}
            </div>

            <div className="mt-1 grid grid-cols-2 gap-1.5">
              {(["light", "dark"] as Mode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => patch({ mode, colors: paletteColors(draft.palette, mode) })}
                  aria-pressed={draft.mode === mode}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border text-[11px] font-bold data-[active=true]:border-primary data-[active=true]:bg-accent/30"
                  data-active={draft.mode === mode}
                >
                  {mode === "light" ? (
                    <Sun className="size-3.5" aria-hidden />
                  ) : (
                    <Moon className="size-3.5" aria-hidden />
                  )}
                  {mode === "light" ? t("appearance.modeLight") : t("appearance.modeDark")}
                </button>
              ))}
            </div>
          </Group>

          <Group title={t("appearance.colors")}>
            {colorKeys.map((key) => (
              <label
                key={key}
                className="flex min-h-10 items-center justify-between gap-2 rounded-lg border bg-surface px-2.5 text-xs font-bold"
              >
                {key === "primary"
                  ? t("appearance.primary")
                  : key === "secondary"
                    ? t("appearance.secondary")
                    : key === "accent"
                      ? t("appearance.accent")
                      : key === "background"
                        ? t("appearance.background")
                        : t("appearance.text")}
                <span className="flex items-center gap-2">
                  <span className="ltr-iso text-[10px] font-normal text-muted-foreground">
                    {draft.colors[key]}
                  </span>
                  <input
                    type="color"
                    value={draft.colors[key]}
                    onChange={(event) => patchColors({ [key]: event.target.value })}
                    aria-label={key}
                    className="size-8 cursor-pointer rounded border bg-transparent"
                  />
                </span>
              </label>
            ))}
            {(textContrast < 4.5 || accentContrast < 4.5) && (
              <div className="grid gap-1.5 rounded-xl bg-warning-soft p-2.5 text-[11px] font-bold text-warning">
                {t("appearance.contrastWarning")}
                <button
                  type="button"
                  onClick={() => patchColors({ text: readableOn(draft.colors.background) })}
                  className="min-h-8 rounded-lg bg-warning px-2 text-[11px] font-bold text-on-warning"
                >
                  {t("appearance.fixAuto")}
                </button>
              </div>
            )}
            {textContrast >= 4.5 && accentContrast >= 4.5 && (
              <p className="text-[11px] font-bold text-success">{t("appearance.contrastOk")}</p>
            )}
          </Group>

          <button
            type="button"
            onClick={() => {
              setDraft(DEFAULT_THEME);
              toast.info(t("appearance.reset"));
            }}
            className="min-h-11 rounded-xl border bg-surface text-sm font-bold text-muted-foreground hover:bg-muted"
          >
            {t("appearance.reset")}
          </button>
        </div>

        <div className="grid content-start gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-card p-2">
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {(["home", "shop", "product", "cart", "checkout"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPage(item)}
                  aria-pressed={page === item}
                  className="min-h-9 shrink-0 rounded-lg px-2.5 text-[11px] font-bold data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
                  data-active={page === item}
                >
                  {t(
                    item === "home"
                      ? "appearance.pageHome"
                      : item === "shop"
                        ? "appearance.pageShop"
                        : item === "product"
                          ? "appearance.pageProduct"
                          : item === "cart"
                            ? "appearance.pageCart"
                            : "appearance.pageCheckout",
                  )}
                </button>
              ))}
            </div>
            <div
              className="flex gap-1 rounded-lg border p-0.5"
              role="group"
              aria-label={t("appearance.preview")}
            >
              {(
                [
                  { key: "mobile", Icon: Smartphone },
                  { key: "tablet", Icon: Tablet },
                  { key: "desktop", Icon: Monitor },
                ] as const
              ).map(({ key, Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDevice(key)}
                  aria-pressed={device === key}
                  aria-label={key}
                  className="grid size-8 place-items-center rounded data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
                  data-active={device === key}
                >
                  <Icon className="size-4" aria-hidden />
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-surface-muted p-3">
            <DraftPreview theme={draft} page={page} device={device} />
          </div>
          <p className="rounded-xl bg-surface-muted p-2.5 text-[11px] text-muted-foreground">
            {t("appearance.adminFixed")}
          </p>
        </div>
      </div>

      {dirty && (
        <div className="fixed inset-x-0 bottom-3 z-40 px-3">
          <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-2 rounded-2xl border bg-ink p-2 text-ink-foreground shadow-lift">
            <span className="text-xs font-bold">{t("appearance.unsaved")}</span>
            <div className="ms-auto flex gap-1.5">
              <button
                type="button"
                onClick={() => setDraft(app.theme)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-current/10 px-3 text-xs font-bold hover:bg-current/20"
              >
                <Undo2 className="size-3.5" aria-hidden />
                {t("common.discard")}
              </button>
              <button
                type="button"
                onClick={() => {
                  app.setTheme(draft);
                  toast.success(t("appearance.saved"));
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground"
              >
                <Save className="size-3.5" aria-hidden />
                {t("common.saveChanges")}
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="mt-5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Palette className="size-3.5" aria-hidden />
        {t("appearance.body")}
      </p>
    </>
  );
}

function AppearancePage() {
  const app = useApp();
  const { t } = app;
  return (
    <AdminShell
      title={t("appearance.title")}
      description={t("appearance.body")}
      wide
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <span aria-hidden>›</span>
          <span className="font-bold text-foreground">{t("appearance.title")}</span>
        </nav>
      }
      action={
        <span className="rounded-full bg-surface-muted px-3 py-1.5 text-[11px] font-bold text-muted-foreground">
          {t("appearance.adminFixed")}
        </span>
      }
    >
      <AppearanceContent />
    </AdminShell>
  );
}
