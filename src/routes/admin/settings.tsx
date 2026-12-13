import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ImagePlus, Plus, Save, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApp, type StoreSettings } from "@/lib/app-state";
import type { SectionKey } from "@/lib/app-state";
import { api, mediaUrl } from "@/lib/api";
import {
  STORE,
  DEMO_RATE_SOURCE,
  DEMO_RATE_UPDATED,
  DEMO_USD_TO_SYP,
  setUsdToSyp,
  setDemoUsdToSyp,
} from "@/lib/store-config";
import { formatAmount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminShell } from "@/components/admin/AdminShell";
import { AppearanceContent } from "@/routes/admin/appearance";
import { BannersContent } from "@/routes/admin/banners";
import { Field } from "@/components/kit";
import { SocialMark } from "@/components/store/SocialIcons";
import { socialLabelKey, type SocialLink } from "@/lib/socials";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Tab =
  | "profile"
  | "currencies"
  | "contact"
  | "hours"
  | "invoice"
  | "policies"
  | "sharing"
  | "ordering"
  | "appearance"
  | "banners"
  | "sections";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({ meta: [{ title: "الإعدادات | إدارة المتجر" }] }),
  component: SettingsPage,
});

const fixedOrder: SectionKey[] = ["hero", "categories", "featured", "offers", "new", "about"];
const sectionKeyMap: Record<SectionKey, string> = {
  hero: "banners.secHero",
  categories: "banners.secCategories",
  featured: "banners.secFeatured",
  offers: "banners.secOffers",
  new: "banners.secNew",
  about: "banners.secAbout",
};

const tabs: { key: Tab; label: string }[] = [
  { key: "profile", label: "settings.tabProfile" },
  { key: "currencies", label: "settings.tabCurrencies" },
  { key: "contact", label: "settings.tabContact" },
  { key: "hours", label: "settings.tabHours" },
  { key: "invoice", label: "settings.tabInvoice" },
  { key: "policies", label: "settings.tabPolicies" },
  { key: "sharing", label: "settings.tabSharing" },
  { key: "ordering", label: "settings.tabOrdering" },
  { key: "appearance", label: "admin.navAppearance" },
  { key: "banners", label: "admin.navBanners" },
  { key: "sections", label: "banners.sections" },
];

function A4Preview({ settings }: { settings: StoreSettings }) {
  const app = useApp();
  const order = app.orders.find((item) => item.invoice) ?? app.orders[0];
  return (
    <div className="rounded-xl border bg-white p-3 text-[9px] leading-snug text-gray-800">
      <div className="flex items-start justify-between gap-2 border-b pb-2">
        <div>
          <p className="text-[11px] font-black">{settings.legalName}</p>
          <p>{settings.address}</p>
          <p className="ltr-iso">{settings.phone}</p>
        </div>
        <div className="text-end">
          <p className="text-[11px] font-black uppercase">INVOICE</p>
          <p className="ltr-iso">{order?.invoice?.no ?? `${settings.invoicePrefix}-2026-0001`}</p>
        </div>
      </div>
      <table className="mt-2 w-full">
        <tbody>
          {(order?.lines ?? []).slice(0, 3).map((line) => (
            <tr key={line.productId} className="border-b border-gray-100">
              <td className="py-1">{line.name[app.lang]}</td>
              <td className="ltr-iso py-1 text-end">{line.qty}</td>
              <td className="ltr-iso py-1 text-end">
                {formatAmount(line.unitUsd * line.qty, "USD")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 border-t pt-1 text-end text-[10px] font-black">
        {formatAmount(
          (order?.lines ?? []).reduce((sum, line) => sum + line.unitUsd * line.qty, 0),
          "USD",
        )}{" "}
        USD
      </p>
      <p className="mt-2 text-[8px] text-gray-500">{settings.invoiceFooter}</p>
    </div>
  );
}

function SettingsPage() {
  const app = useApp();
  const { t } = app;
  const [tab, setTab] = useState<Tab>("profile");
  const [draft, setDraft] = useState<StoreSettings>(app.settings);
  const [dirtyTab, setDirtyTab] = useState<Tab | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [iconUploading, setIconUploading] = useState<string | null>(null);
  const [rateDialog, setRateDialog] = useState(false);
  const [overrideRate, setOverrideRate] = useState(String(DEMO_USD_TO_SYP));
  const [overrideReason, setOverrideReason] = useState("");
  const [liveRate, setLiveRate] = useState<{
    usdToSyp: number;
    source: string;
    updatedAt: string;
  } | null>(null);
  const [policyPreview, setPolicyPreview] = useState<"terms" | "privacy" | null>(null);

  // The shared branding arrives from the API after mount, so the form follows it.
  useEffect(() => {
    if (!dirtyTab) setDraft(app.settings);
  }, [app.settings, dirtyTab]);

  // Exchange rate comes from sp-today.com through the backend.
  useEffect(() => {
    let cancelled = false;
    api
      .rate()
      .then((data) => {
        if (!cancelled) {
          setLiveRate(data);
          setOverrideRate(String(data.usdToSyp));
        }
      })
      .catch(() => {
        /* API offline: keep the built-in rate */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const patch = (next: Partial<StoreSettings>) => {
    setDraft((prev) => ({ ...prev, ...next }));
    setDirtyTab(tab);
  };

  const save = () => {
    app.saveSettings(draft);
    setDirtyTab(null);
    // The name and the logo (also the tab icon) are shared by every visitor.
    api
      .saveBranding({ storeName: draft.storeName, logoUrl: draft.logo })
      .then(() => toast.success(t("settings.saved")))
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("editor.uploadFailed")),
      );
  };

  // The logo is a real file in the media library, like product images.
  const uploadImage = async (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) {
      toast.error(t("settings.imageType"));
      return;
    }
    setLogoUploading(true);
    try {
      const [item] = await app.uploadMedia([file]);
      if (!item) throw new Error(t("editor.uploadFailed"));
      const value = mediaUrl(item.url) ?? item.url;
      // Apply at once, so the header and the browser tab change right away.
      patch({ logo: value });
      app.saveSettings({ logo: value });
      await api.saveBranding({ storeName: draft.storeName, logoUrl: value });
      toast.success(t("common.done"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    } finally {
      setLogoUploading(false);
    }
  };

  // A custom channel shows the logo the admin uploads.
  const patchSocial = (id: string, next: Partial<SocialLink>) =>
    patch({ socials: draft.socials.map((item) => (item.id === id ? { ...item, ...next } : item)) });

  const addSocial = () =>
    patch({
      socials: [
        ...draft.socials,
        {
          id: `social-${Date.now()}`,
          channel: "custom",
          label: "",
          url: "",
          icon: null,
          visible: true,
        },
      ],
    });

  const removeSocial = (id: string) =>
    patch({ socials: draft.socials.filter((item) => item.id !== id) });

  const uploadSocialIcon = async (id: string, file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(file.type)) {
      toast.error(t("settings.imageType"));
      return;
    }
    setIconUploading(id);
    try {
      const [item] = await app.uploadMedia([file]);
      if (!item) throw new Error(t("editor.uploadFailed"));
      patchSocial(id, { icon: mediaUrl(item.url) ?? item.url });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    } finally {
      setIconUploading(null);
    }
  };

  const clearImage = async () => {
    patch({ logo: null });
    app.saveSettings({ logo: null });
    try {
      await api.saveBranding({ storeName: draft.storeName, logoUrl: null });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("editor.uploadFailed"));
    }
  };

  return (
    <AdminShell
      title={t("settings.title")}
      description={t("settings.body")}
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
          <span className="font-bold text-foreground">{t("settings.title")}</span>
        </nav>
      }
    >
      <div className="flex gap-1 overflow-x-auto no-scrollbar rounded-2xl border bg-card p-1.5">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            aria-pressed={tab === item.key}
            className={cn(
              "min-h-10 shrink-0 rounded-xl px-3 text-xs font-bold transition",
              tab === item.key
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted",
            )}
          >
            {t(item.label)}
          </button>
        ))}
      </div>

      <div
        className={cn(
          "mt-3 grid gap-3",
          tab === "invoice" || tab === "sharing" ? "lg:grid-cols-[minmax(0,1fr)_340px]" : "",
        )}
      >
        <div className="grid content-start gap-3">
          {tab === "profile" && (
            <section className="grid gap-3 rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("settings.tabProfile")}</h2>
              <Field label={t("settings.storeName")} htmlFor="settings-name">
                <Input
                  id="settings-name"
                  value={draft.storeName}
                  onChange={(event) => patch({ storeName: event.target.value })}
                  className="h-11"
                />
              </Field>
              <Field
                label={t("settings.shortDescription")}
                htmlFor="settings-desc"
                hint={`${draft.seoDescription.length}/160`}
              >
                <Textarea
                  id="settings-desc"
                  value={draft.seoDescription}
                  maxLength={160}
                  onChange={(event) => patch({ seoDescription: event.target.value })}
                  rows={2}
                />
              </Field>
              <div className="grid gap-3">
                <div className="grid gap-1.5">
                  <span className="text-sm font-bold">{t("settings.logo")}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl border bg-surface">
                      {draft.logo ? (
                        <img
                          src={draft.logo}
                          alt={t("settings.logo")}
                          className="size-full object-cover"
                        />
                      ) : (
                        <ImagePlus className="size-6 text-muted-foreground" aria-hidden />
                      )}
                    </span>
                    <label className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold hover:bg-muted">
                      <Upload className="size-3.5" aria-hidden />
                      {logoUploading ? t("editor.uploading") : t("settings.uploadLogo")}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        disabled={logoUploading}
                        onChange={(event) => void uploadImage(event.target.files?.[0])}
                      />
                    </label>
                    {draft.logo && (
                      <button
                        type="button"
                        onClick={() => void clearImage()}
                        className="min-h-10 rounded-xl border px-3 text-xs font-bold text-muted-foreground hover:bg-muted"
                      >
                        {t("common.remove")}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground">{t("settings.logoHint")}</p>
                </div>
              </div>
            </section>
          )}

          {tab === "currencies" && (
            <>
              <section className="grid gap-3 rounded-3xl border bg-card p-4">
                <h2 className="font-black">{t("settings.tabCurrencies")}</h2>
                <Field
                  label={t("settings.baseCurrency")}
                  htmlFor="base-currency"
                  hint={t("settings.roundingHint")}
                >
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled
                      className="min-h-10 flex-1 rounded-xl border bg-primary text-xs font-bold text-primary-foreground"
                    >
                      USD
                    </button>
                    <button
                      type="button"
                      disabled
                      className="min-h-10 flex-1 rounded-xl border bg-surface text-xs font-bold text-muted-foreground"
                    >
                      SYP
                    </button>
                  </div>
                  <p className="mt-1 rounded-lg bg-surface-muted p-2 text-[11px] text-muted-foreground">
                    {t("settings.newSypNote")} — {t("demo.mode")}
                  </p>
                </Field>
                <div className="grid gap-1.5">
                  <span className="text-sm font-bold">{t("settings.displayCurrencies")}</span>
                  {(["USD", "SYP"] as const).map((currency) => (
                    <label
                      key={currency}
                      className="flex min-h-10 items-center gap-2 rounded-xl border bg-surface px-3 text-xs font-bold"
                    >
                      <Checkbox
                        checked={draft.enabledCurrencies.includes(currency)}
                        onCheckedChange={(checked) =>
                          patch({
                            enabledCurrencies:
                              checked === true
                                ? [...draft.enabledCurrencies, currency]
                                : draft.enabledCurrencies.filter((item) => item !== currency),
                          })
                        }
                      />
                      {currency === "SYP" ? t("settings.newSypNote") : "USD"}
                    </label>
                  ))}
                  <p className="text-[11px] text-muted-foreground">
                    {t("settings.displayCurrenciesHint")}
                  </p>
                </div>
              </section>

              <section className="grid gap-2 rounded-3xl border bg-card p-4">
                <h2 className="font-black">{t("settings.rate")}</h2>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-surface-muted px-2.5 py-1 font-bold">
                    1 USD ={" "}
                    <span className="ltr-iso">
                      {new Intl.NumberFormat("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }).format(
                        draft.rateMode === "manual"
                          ? draft.manualRate
                          : (liveRate?.usdToSyp ?? DEMO_USD_TO_SYP),
                      )}
                    </span>{" "}
                    ل.س
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 font-bold",
                      draft.rateMode === "manual"
                        ? "bg-warning-soft text-warning"
                        : liveRate
                          ? "bg-success-soft text-success"
                          : "bg-surface-muted text-muted-foreground",
                    )}
                  >
                    {draft.rateMode === "manual"
                      ? t("settings.rateManual")
                      : liveRate
                        ? t("settings.rateLive")
                        : t("settings.rateCached")}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {t("settings.rateSource")}:{" "}
                  {draft.rateMode === "manual"
                    ? t("settings.rateManual")
                    : (liveRate?.source ?? DEMO_RATE_SOURCE[app.lang])}{" "}
                  · {t("settings.rateUpdated")}:{" "}
                  {draft.rateMode === "manual"
                    ? app.date(new Date().toISOString(), true)
                    : app.date(liveRate?.updatedAt ?? DEMO_RATE_UPDATED, true)}
                </p>

                <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                  {t("settings.rateOverride")}
                  <Switch
                    checked={draft.rateMode === "manual"}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        const value =
                          Number(overrideRate) ||
                          draft.manualRate ||
                          liveRate?.usdToSyp ||
                          DEMO_USD_TO_SYP;
                        setOverrideRate(String(value));
                        setDraft((prev) => ({ ...prev, rateMode: "manual", manualRate: value }));
                        app.saveSettings({ rateMode: "manual", manualRate: value });
                        setUsdToSyp(value);
                        setDemoUsdToSyp(value);
                        toast.success(t("common.done"));
                      } else {
                        setDraft((prev) => ({ ...prev, rateMode: "live" }));
                        app.saveSettings({ rateMode: "live" });
                        api
                          .rate()
                          .then((data) => {
                            setLiveRate(data);
                            setOverrideRate(String(data.usdToSyp));
                            setUsdToSyp(data.usdToSyp);
                            setDemoUsdToSyp(data.usdToSyp);
                            toast.success(t("common.done"));
                          })
                          .catch(() => {
                            toast.error(t("editor.uploadFailed"));
                          });
                      }
                    }}
                  />
                </label>

                {draft.rateMode === "manual" && (
                  <div className="grid gap-2 rounded-xl border bg-surface p-3">
                    <Field label={t("settings.rate")} htmlFor="manual-rate">
                      <Input
                        id="manual-rate"
                        value={overrideRate}
                        onChange={(event) =>
                          setOverrideRate(event.target.value.replace(/[^\d.]/g, ""))
                        }
                        className="ltr-iso h-11"
                        inputMode="decimal"
                      />
                    </Field>
                    <div className="flex gap-2">
                      <Button
                        className="h-10 rounded-xl"
                        onClick={() => {
                          const value = Number(overrideRate);
                          if (!Number.isFinite(value) || value <= 0) {
                            toast.error(t("editor.uploadFailed"));
                            return;
                          }
                          setDraft((prev) => ({ ...prev, manualRate: value, rateMode: "manual" }));
                          app.saveSettings({ manualRate: value, rateMode: "manual" });
                          setUsdToSyp(value);
                          setDemoUsdToSyp(value);
                          toast.success(t("common.done"));
                        }}
                      >
                        {t("common.save")}
                      </Button>
                      <Button
                        variant="outline"
                        className="h-10 rounded-xl"
                        onClick={() => {
                          setDraft((prev) => ({ ...prev, rateMode: "live" }));
                          app.saveSettings({ rateMode: "live" });
                          api
                            .rate()
                            .then((data) => {
                              setLiveRate(data);
                              setOverrideRate(String(data.usdToSyp));
                              setUsdToSyp(data.usdToSyp);
                              setDemoUsdToSyp(data.usdToSyp);
                              toast.success(t("common.done"));
                            })
                            .catch(() => {
                              toast.error(t("editor.uploadFailed"));
                            });
                        }}
                      >
                        {t("settings.rateLive")}
                      </Button>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}

          {tab === "contact" && (
            <section className="grid gap-3 rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("settings.tabContact")}</h2>
              <p className="text-[11px] text-muted-foreground">{t("settings.contactBody")}</p>
              <Field
                label={t("settings.whatsapp")}
                htmlFor="settings-whatsapp"
                hint={t("settings.whatsappHint")}
              >
                <Input
                  id="settings-whatsapp"
                  value={draft.whatsapp}
                  onChange={(event) =>
                    patch({ whatsapp: event.target.value.replace(/[^\d]/g, "") })
                  }
                  className="ltr-iso h-11"
                  inputMode="tel"
                />
              </Field>
              <Field label={t("settings.phone")} htmlFor="settings-phone">
                <Input
                  id="settings-phone"
                  value={draft.phone}
                  onChange={(event) => patch({ phone: event.target.value })}
                  className="ltr-iso h-11"
                />
              </Field>
              <Field label={t("settings.address")} htmlFor="settings-address">
                <Input
                  id="settings-address"
                  value={draft.address}
                  onChange={(event) => patch({ address: event.target.value })}
                  className="h-11"
                />
              </Field>
              <Field label={t("settings.mapProvider")} hint={t("settings.mapProviderHint")}>
                <div className="inline-flex rounded-xl border bg-surface p-0.5">
                  {(
                    [
                      { value: "google", label: t("settings.mapGoogle") },
                      { value: "openstreetmap", label: t("settings.mapOsm") },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => patch({ mapProvider: option.value })}
                      aria-pressed={draft.mapProvider === option.value}
                      className={cn(
                        "min-h-9 rounded-lg px-3 text-xs font-black transition",
                        draft.mapProvider === option.value
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </Field>
              <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {t("settings.floatingButton")}
                <Switch
                  checked={draft.floatingWhatsapp}
                  onCheckedChange={(checked) => patch({ floatingWhatsapp: checked })}
                />
              </label>

              <div className="grid gap-2 border-t pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-black">{t("settings.social")}</p>
                    <p className="text-[11px] text-muted-foreground">{t("settings.socialsBody")}</p>
                  </div>
                  <Button
                    variant="outline"
                    className="h-9 shrink-0 rounded-xl px-2.5 text-xs"
                    onClick={addSocial}
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {t("settings.addSocial")}
                  </Button>
                </div>

                <ul className="grid gap-2">
                  {draft.socials.map((link) => {
                    const label = link.label.trim() || t(socialLabelKey(link.channel));
                    return (
                      <li
                        key={link.id}
                        className={cn(
                          "grid gap-2 rounded-2xl border bg-surface p-2.5",
                          !link.visible && "opacity-60",
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl border bg-card">
                            <SocialMark link={link} className="size-6" />
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-bold">{label}</span>
                          <Switch
                            checked={link.visible}
                            onCheckedChange={(checked) =>
                              patchSocial(link.id, { visible: checked })
                            }
                            aria-label={label}
                          />
                          {link.channel === "custom" && (
                            <button
                              type="button"
                              onClick={() => removeSocial(link.id)}
                              aria-label={`${t("common.remove")} ${label}`}
                              className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                            >
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          )}
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Input
                            value={link.label}
                            placeholder={t(socialLabelKey(link.channel))}
                            aria-label={t("settings.socialLabel")}
                            onChange={(event) =>
                              patchSocial(link.id, { label: event.target.value })
                            }
                            className="h-10"
                          />
                          <Input
                            value={link.url}
                            placeholder="https://"
                            aria-label={t("settings.socialUrl")}
                            onChange={(event) => patchSocial(link.id, { url: event.target.value })}
                            className="ltr-iso h-10"
                          />
                        </div>
                        {link.channel === "custom" && (
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border bg-card px-2.5 text-xs font-bold hover:bg-muted">
                              <Upload className="size-3.5" aria-hidden />
                              {iconUploading === link.id
                                ? t("editor.uploading")
                                : t("settings.socialIcon")}
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                className="sr-only"
                                disabled={iconUploading === link.id}
                                onChange={(event) =>
                                  void uploadSocialIcon(link.id, event.target.files?.[0])
                                }
                              />
                            </label>
                            <span className="text-[11px] text-muted-foreground">
                              {t("settings.socialIconHint")}
                            </span>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          )}

          {tab === "hours" && (
            <section className="grid gap-3 rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("settings.tabHours")}</h2>
              <p className="text-[11px] text-muted-foreground">{t("settings.hoursBody")}</p>
              <Field
                label={t("settings.hours")}
                htmlFor="settings-hours"
                hint={t("settings.hoursHint")}
              >
                <Input
                  id="settings-hours"
                  value={draft.hours}
                  onChange={(event) => patch({ hours: event.target.value })}
                  className="h-11"
                />
              </Field>
              <Field
                label={t("settings.hoursNote")}
                htmlFor="settings-hours-note"
                hint={t("settings.hoursNoteHint")}
              >
                <Input
                  id="settings-hours-note"
                  value={draft.hoursNote}
                  onChange={(event) => patch({ hoursNote: event.target.value })}
                  className="h-11"
                />
              </Field>
              <div className="rounded-2xl border bg-surface p-3 text-sm">
                <p className="font-bold">{draft.hours}</p>
                {draft.hoursNote && (
                  <p className="mt-1 text-xs text-muted-foreground">{draft.hoursNote}</p>
                )}
              </div>
            </section>
          )}

          {tab === "invoice" && (
            <section className="grid gap-3 rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("settings.tabInvoice")}</h2>
              <Field label={t("settings.legalName")} htmlFor="settings-legal">
                <Input
                  id="settings-legal"
                  value={draft.legalName}
                  onChange={(event) => patch({ legalName: event.target.value })}
                  className="h-11"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("settings.invoicePrefix")} htmlFor="settings-prefix">
                  <Input
                    id="settings-prefix"
                    value={draft.invoicePrefix}
                    onChange={(event) => patch({ invoicePrefix: event.target.value.toUpperCase() })}
                    className="ltr-iso h-11"
                    maxLength={6}
                  />
                </Field>
                <Field label={t("settings.phone")} htmlFor="settings-invoice-phone">
                  <Input
                    id="settings-invoice-phone"
                    value={draft.phone}
                    onChange={(event) => patch({ phone: event.target.value })}
                    className="ltr-iso h-11"
                  />
                </Field>
              </div>
              <Field label={t("settings.invoiceFooter")} htmlFor="settings-invoice-footer">
                <Textarea
                  id="settings-invoice-footer"
                  value={draft.invoiceFooter}
                  onChange={(event) => patch({ invoiceFooter: event.target.value })}
                  rows={2}
                />
              </Field>
            </section>
          )}

          {tab === "policies" && (
            <section className="grid gap-3 rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("settings.tabPolicies")}</h2>
              <Field label={t("settings.terms")} htmlFor="settings-terms">
                <Textarea
                  id="settings-terms"
                  value={draft.terms}
                  onChange={(event) => patch({ terms: event.target.value })}
                  rows={4}
                />
                <button
                  type="button"
                  onClick={() => setPolicyPreview("terms")}
                  className="mt-1 min-h-8 w-fit rounded-lg border px-2 text-[11px] font-bold hover:bg-muted"
                >
                  {t("settings.preview")}
                </button>
              </Field>
              <Field label={t("settings.privacy")} htmlFor="settings-privacy">
                <Textarea
                  id="settings-privacy"
                  value={draft.privacy}
                  onChange={(event) => patch({ privacy: event.target.value })}
                  rows={4}
                />
                <button
                  type="button"
                  onClick={() => setPolicyPreview("privacy")}
                  className="mt-1 min-h-8 w-fit rounded-lg border px-2 text-[11px] font-bold hover:bg-muted"
                >
                  {t("settings.preview")}
                </button>
              </Field>
            </section>
          )}

          {tab === "sharing" && (
            <section className="grid gap-3 rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("settings.tabSharing")}</h2>
              <Field label={t("settings.seoTitle")} htmlFor="settings-seo-title">
                <Input
                  id="settings-seo-title"
                  value={draft.seoTitle}
                  onChange={(event) => patch({ seoTitle: event.target.value })}
                  className="h-11"
                  maxLength={70}
                />
              </Field>
              <Field label={t("settings.seoDescription")} htmlFor="settings-seo-desc">
                <Textarea
                  id="settings-seo-desc"
                  value={draft.seoDescription}
                  onChange={(event) => patch({ seoDescription: event.target.value })}
                  rows={2}
                  maxLength={160}
                />
              </Field>
              <Field
                label={t("settings.shareImage")}
                htmlFor="settings-share-image"
                hint={t("settings.shareImage")}
              >
                <Input
                  id="settings-share-image"
                  type="file"
                  accept="image/*"
                  className="h-11 py-2.5 text-xs"
                />
              </Field>
            </section>
          )}

          {tab === "ordering" && (
            <section className="grid gap-3 rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("settings.tabOrdering")}</h2>
              <label className="flex min-h-12 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
                {app.storeStatus === "active" ? t("settings.ordering") : t("store.pausedTitle")}
                <Switch
                  checked={app.storeStatus === "active"}
                  onCheckedChange={(checked) => {
                    app.setStoreStatus(checked ? "active" : "paused");
                    toast.success(t("common.done"));
                  }}
                />
              </label>
              <p className="text-[11px] text-muted-foreground">{t("settings.orderingHint")}</p>
              <Field label={t("settings.orderingMessage")} htmlFor="settings-ordering-message">
                <Textarea
                  id="settings-ordering-message"
                  value={draft.orderingMessage}
                  onChange={(event) => patch({ orderingMessage: event.target.value })}
                  rows={2}
                  placeholder={t("store.pausedBody")}
                />
              </Field>
              <div className="grid gap-3 border-t pt-3 sm:grid-cols-2">
                <Field
                  label={t("settings.maxQtyRetail")}
                  htmlFor="settings-max-qty-retail"
                  hint={t("settings.maxQtyHint")}
                >
                  <Input
                    id="settings-max-qty-retail"
                    type="number"
                    min={1}
                    value={draft.retailMaxQty}
                    onChange={(event) =>
                      patch({ retailMaxQty: Math.max(1, Number(event.target.value) || 1) })
                    }
                    className="ltr-iso h-11"
                  />
                </Field>
                <Field
                  label={t("settings.maxQtyHalf")}
                  htmlFor="settings-max-qty-half"
                  hint={t("settings.maxQtyHint")}
                >
                  <Input
                    id="settings-max-qty-half"
                    type="number"
                    min={1}
                    value={draft.halfMaxQty}
                    onChange={(event) =>
                      patch({ halfMaxQty: Math.max(1, Number(event.target.value) || 1) })
                    }
                    className="ltr-iso h-11"
                  />
                </Field>
              </div>
              <p className="text-[11px] text-muted-foreground">{t("settings.maxQtyWholesale")}</p>
            </section>
          )}

          {tab === "appearance" && (
            <section className="grid gap-3">
              <AppearanceContent />
            </section>
          )}

          {tab === "banners" && (
            <section className="grid gap-3">
              <BannersContent />
            </section>
          )}

          {tab === "sections" && (
            <section className="grid gap-3 rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("banners.sections")}</h2>
              <p className="text-[11px] text-muted-foreground">{t("banners.sectionsHint")}</p>
              <ul className="mt-2 grid gap-1.5">
                {fixedOrder.map((key, index) => (
                  <li
                    key={key}
                    className="flex min-h-11 items-center gap-2 rounded-xl border bg-surface px-2.5"
                  >
                    <span className="ltr-iso grid size-6 place-items-center rounded-lg bg-surface-muted text-[10px] font-black text-muted-foreground">
                      {index + 1}
                    </span>
                    <span className="flex-1 text-sm font-bold">{t(sectionKeyMap[key])}</span>
                    <Switch
                      checked={app.sections[key]}
                      onCheckedChange={(checked) => app.setSection(key, checked)}
                      aria-label={t(sectionKeyMap[key])}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {(tab === "invoice" || tab === "sharing") && (
          <aside className="grid content-start gap-3">
            {tab === "invoice" && (
              <section className="rounded-3xl border bg-card p-3">
                <p className="mb-2 text-sm font-black">{t("settings.invoicePreview")}</p>
                <div className="rounded-xl bg-surface-muted p-2">
                  <A4Preview settings={draft} />
                </div>
              </section>
            )}

            {tab === "sharing" && (
              <section className="rounded-3xl border bg-card p-3">
                <p className="mb-2 text-sm font-black">{t("settings.whatsappPreview")}</p>
                <div className="overflow-hidden rounded-xl border bg-surface">
                  <div className="h-20 bg-surface-muted" aria-hidden />
                  <div className="p-2.5">
                    <p className="ltr-iso text-[10px] text-muted-foreground">fikra.store</p>
                    <p className="line-clamp-2 text-sm font-bold">{draft.seoTitle}</p>
                    <p className="line-clamp-2 text-[11px] text-muted-foreground">
                      {draft.seoDescription}
                    </p>
                  </div>
                </div>
              </section>
            )}
          </aside>
        )}
      </div>

      {dirtyTab && (
        <div className="fixed inset-x-0 bottom-[52px] z-40 px-3">
          <div className="mx-auto flex max-w-lg flex-wrap items-center gap-2 rounded-2xl border bg-ink p-2 text-ink-foreground shadow-lift">
            <span className="text-xs font-bold">{t("settings.saveBar")}</span>
            <div className="ms-auto flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDraft(app.settings);
                  setDirtyTab(null);
                }}
                className="min-h-9 rounded-lg bg-current/10 px-3 text-xs font-bold hover:bg-current/20"
              >
                {t("common.discard")}
              </button>
              <button
                type="button"
                onClick={save}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground"
              >
                <Save className="size-3.5" aria-hidden />
                {t("common.saveChanges")}
              </button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={rateDialog} onOpenChange={setRateDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("settings.rateOverride")}</DialogTitle>
            <DialogDescription>
              {t("settings.rateSource")}: {DEMO_RATE_SOURCE[app.lang]}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Field label={t("settings.rate")} htmlFor="override-rate">
              <Input
                id="override-rate"
                value={overrideRate}
                onChange={(event) => setOverrideRate(event.target.value.replace(/[^\d.]/g, ""))}
                className="ltr-iso h-11"
                inputMode="decimal"
              />
            </Field>
            <Field label={t("settings.rateReason")} htmlFor="override-reason">
              <Input
                id="override-reason"
                value={overrideReason}
                onChange={(event) => setOverrideReason(event.target.value)}
                className="h-11"
              />
            </Field>
            <p className="rounded-lg bg-surface-muted p-2 text-[11px] text-muted-foreground">
              {t("settings.rounding")} — {t("settings.roundingHint")}
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setRateDialog(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => {
                toast.success(t("common.done"));
                setRateDialog(false);
              }}
            >
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={policyPreview !== null}
        onOpenChange={(open) => !open && setPolicyPreview(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {policyPreview === "terms" ? t("settings.terms") : t("settings.privacy")}
            </DialogTitle>
          </DialogHeader>
          <p className="max-h-72 overflow-y-auto whitespace-pre-wrap text-sm text-muted-foreground">
            {policyPreview === "terms" ? draft.terms : draft.privacy}
          </p>
          <DialogFooter>
            <Button onClick={() => setPolicyPreview(null)}>
              <Check className="size-4" aria-hidden />
              {t("common.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
