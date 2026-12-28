import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Save, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useApp, type StoreSettings } from "@/shared/lib/app-state";
import type { SectionKey } from "@/shared/lib/app-state";
import { api, mediaUrl } from "@/shared/lib/api";
import {
  STORE,
  DEMO_RATE_SOURCE,
  USD_TO_SYP,
  setUsdToSyp,
  setDemoUsdToSyp,
} from "@/shared/lib/store-config";
import { formatAmount } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { AdminPage } from "@/modules/admin/AdminPage";
import { AppearanceContent } from "@/routes/admin/appearance";
import { BannersContent } from "@/routes/admin/banners";
import { Field } from "@/shared/kit";
import { SocialMark } from "@/modules/storefront/components/SocialIcons";
import { LOGO_SRC } from "@/modules/storefront/components/Chrome";
import { socialLabelKey, type SocialLink } from "@/shared/lib/socials";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Switch } from "@/shared/ui/switch";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { fixedOrder, sectionKeyMap, tabs, A4Preview } from "@/modules/admin/settings-shared";
import { createSettingsActions } from "@/modules/admin/settings-actions";
import { ProfileSettings } from "@/modules/admin/settings/profile-settings";
import { CurrencySettings } from "@/modules/admin/settings/currency-settings";
import { CitiesSettings } from "@/modules/admin/settings/cities-settings";
import { ContactSettings } from "@/modules/admin/settings/contact-settings";
import { HoursInvoiceSettings } from "@/modules/admin/settings/hours-invoice-settings";
import { BannerSections } from "@/modules/admin/settings/banner-sections";
import { MarketerDefaultsSettings } from "@/modules/admin/settings/marketer-defaults-settings";
type Tab =
  | "profile"
  | "currencies"
  | "cities"
  | "contact"
  | "hours"
  | "invoice"
  | "policies"
  | "sharing"
  | "ordering"
  | "appearance"
  | "banners"
  | "sections"
  | "marketers";
export const Route = createFileRoute("/admin/settings")({
  head: () => ({ meta: [{ title: "الإعدادات | إدارة المتجر" }] }),
  component: SettingsPage,
});
function SettingsPage() {
  const app = useApp();
  const { t } = app;
  const [tab, setTab] = useState<Tab>("profile");
  const [draft, setDraft] = useState<StoreSettings>(app.settings);
  const [dirtyTab, setDirtyTab] = useState<Tab | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [iconUploading, setIconUploading] = useState<string | null>(null);
  const [rateDialog, setRateDialog] = useState(false);
  const [overrideRate, setOverrideRate] = useState(USD_TO_SYP > 0 ? String(USD_TO_SYP) : "");
  const [overrideReason, setOverrideReason] = useState("");
  const [liveRate, setLiveRate] = useState<{
    usdToSyp: number;
    source: string;
    updatedAt: string;
    mode: "live" | "manual";
  } | null>(null);
  const [policyPreview, setPolicyPreview] = useState<"terms" | "privacy" | null>(null);
  // The shared branding arrives from the API after mount, so the form follows it.
  useEffect(() => {
    if (!dirtyTab) setDraft(app.settings);
  }, [app.settings, dirtyTab]);
  // Admin currencies show the last stored sell rate, and keep reading it.
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      api
        .rate()
        .then((data) => {
          if (cancelled) return;
          setLiveRate(data);
          setUsdToSyp(data.usdToSyp);
          setDemoUsdToSyp(data.usdToSyp);
          setDraft((prev) => ({
            ...prev,
            rateMode: data.mode,
            manualRate: data.mode === "manual" ? data.usdToSyp : prev.manualRate,
          }));
          if (data.mode !== "manual") setOverrideRate(String(data.usdToSyp));
        })
        .catch(() => {
          /* Keep the last cached stored rate. */
        });
    };
    load();
    const timer = window.setInterval(load, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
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
      .saveBranding({ storeName: draft.storeName, logoUrl: draft.logo, whatsapp: draft.whatsapp })
      .then(() => toast.success(t("settings.saved")))
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("editor.uploadFailed")),
      );
  };
  const { uploadImage, patchSocial, addSocial, removeSocial, uploadSocialIcon, clearImage } =
    createSettingsActions({ app, draft, patch, setLogoUploading, setIconUploading, t });
  return (
    <AdminPage
      title={t("settings.title")}
      fill={tab === "cities"}
      toolbar={
        <div className="flex w-full gap-1 overflow-x-auto no-scrollbar rounded-2xl border bg-card p-1.5">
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
      }
    >
      {tab === "cities" ? (
        <CitiesSettings tab={tab} t={t} />
      ) : (
      <div
        className={cn(
          "grid gap-3",
          tab === "invoice" || tab === "sharing" ? "lg:grid-cols-[minmax(0,1fr)_340px]" : "",
        )}
      >
        <div className="grid content-start gap-3">
          <ProfileSettings {...{ clearImage, draft, logoUploading, patch, t, tab, uploadImage }} />
          <CurrencySettings
            {...{
              app,
              draft,
              liveRate,
              overrideRate,
              patch,
              setDraft,
              setLiveRate,
              setOverrideRate,
              t,
              tab,
            }}
          />
          <ContactSettings
            {...{
              addSocial,
              draft,
              iconUploading,
              patch,
              patchSocial,
              removeSocial,
              t,
              tab,
              uploadSocialIcon,
            }}
          />
          <HoursInvoiceSettings {...{ app, draft, patch, setPolicyPreview, t, tab }} />
          <BannerSections {...{ app, t, tab }} />
          <MarketerDefaultsSettings tab={tab} />
        </div>
        {(tab === "invoice" || tab === "sharing") && (
          <aside className="grid content-start gap-3">
            {tab === "invoice" && (
              <section className="rounded-2xl border bg-card p-3">
                <p className="mb-2 text-sm font-black">{t("settings.invoicePreview")}</p>
                <div className="rounded-xl bg-surface-muted p-2">
                  <A4Preview settings={draft} />
                </div>
              </section>
            )}
            {tab === "sharing" && (
              <section className="rounded-2xl border bg-card p-3">
                <p className="mb-2 text-sm font-black">{t("settings.whatsappPreview")}</p>
                <div className="overflow-hidden rounded-xl border bg-surface">
                  <div className="h-20 bg-surface-muted" aria-hidden />
                  <div className="p-2.5">
                    <p className="ltr-iso text-[10px] text-muted-foreground">متجر فكرة</p>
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
      )}
      {dirtyTab && (
        <div className="fixed inset-x-0 bottom-13 z-40 px-3">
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
              {t("settings.rateSource")}: {DEMO_RATE_SOURCE.ar}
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
    </AdminPage>
  );
}
