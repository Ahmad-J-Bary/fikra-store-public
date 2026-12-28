import { Check, Save } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { createSettingsActions } from "@/modules/admin/settings-actions";
import type { Tab } from "@/modules/admin/settings-shared";
import { api } from "@/shared/lib/api";
import { useApp, type StoreSettings } from "@/shared/lib/app-state";
import { DEMO_RATE_SOURCE, USD_TO_SYP, setDemoUsdToSyp, setUsdToSyp } from "@/shared/lib/store-config";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Field } from "@/shared/kit";
import { Input } from "@/shared/ui/input";

type RateState = {
  usdToSyp: number;
  source: string;
  updatedAt: string;
  mode: "live" | "manual";
};

type SettingsContextValue = {
  tab: Tab;
  draft: StoreSettings;
  patch: (next: Partial<StoreSettings>) => void;
  liveRate: RateState | null;
  overrideRate: string;
  setOverrideRate: (value: string) => void;
  setDraft: React.Dispatch<React.SetStateAction<StoreSettings>>;
  setLiveRate: (value: RateState) => void;
  logoUploading: boolean;
  iconUploading: string | null;
  uploadImage: ReturnType<typeof createSettingsActions>["uploadImage"];
  patchSocial: ReturnType<typeof createSettingsActions>["patchSocial"];
  addSocial: ReturnType<typeof createSettingsActions>["addSocial"];
  removeSocial: ReturnType<typeof createSettingsActions>["removeSocial"];
  uploadSocialIcon: ReturnType<typeof createSettingsActions>["uploadSocialIcon"];
  clearImage: ReturnType<typeof createSettingsActions>["clearImage"];
  setPolicyPreview: (value: "terms" | "privacy" | null) => void;
  t: (key: string) => string;
  app: ReturnType<typeof useApp>;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function useSettingsPage() {
  const value = useContext(SettingsContext);
  if (!value) throw new Error("useSettingsPage must be used within SettingsProvider");
  return value;
}

export function SettingsProvider({ tab, children }: { tab: Tab; children: ReactNode }) {
  const app = useApp();
  const { t } = app;
  const [draft, setDraft] = useState<StoreSettings>(app.settings);
  const [dirtyTab, setDirtyTab] = useState<Tab | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [iconUploading, setIconUploading] = useState<string | null>(null);
  const [rateDialog, setRateDialog] = useState(false);
  const [overrideRate, setOverrideRate] = useState(USD_TO_SYP > 0 ? String(USD_TO_SYP) : "");
  const [overrideReason, setOverrideReason] = useState("");
  const [liveRate, setLiveRate] = useState<RateState | null>(null);
  const [policyPreview, setPolicyPreview] = useState<"terms" | "privacy" | null>(null);

  useEffect(() => {
    if (!dirtyTab) setDraft(app.settings);
  }, [app.settings, dirtyTab]);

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
    api
      .saveBranding({ storeName: draft.storeName, logoUrl: draft.logo, whatsapp: draft.whatsapp })
      .then(() => toast.success(t("settings.saved")))
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("editor.uploadFailed")),
      );
  };

  const { uploadImage, patchSocial, addSocial, removeSocial, uploadSocialIcon, clearImage } =
    createSettingsActions({ app, draft, patch, setLogoUploading, setIconUploading, t });

  const value = useMemo(
    () => ({
      tab,
      draft,
      patch,
      liveRate,
      overrideRate,
      setOverrideRate,
      setDraft,
      setLiveRate,
      logoUploading,
      iconUploading,
      uploadImage,
      patchSocial,
      addSocial,
      removeSocial,
      uploadSocialIcon,
      clearImage,
      setPolicyPreview,
      t,
      app,
    }),
    [
      tab,
      draft,
      liveRate,
      overrideRate,
      logoUploading,
      iconUploading,
      uploadImage,
      patchSocial,
      addSocial,
      removeSocial,
      uploadSocialIcon,
      clearImage,
      t,
      app,
    ],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
      {dirtyTab ? (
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
      ) : null}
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
    </SettingsContext.Provider>
  );
}