// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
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
import { currencySymbol, formatAmount } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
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

type StoredRate = {
  usdToSyp: number;
  source: string;
  updatedAt: string;
  mode: "live" | "manual";
};

function applyStoredRate(
  data: StoredRate,
  setLiveRate: (value: StoredRate) => void,
  setOverrideRate: (value: string) => void,
  setDraft: (updater: (prev: Record<string, any>) => Record<string, any>) => void,
  app: { saveSettings: (next: Record<string, unknown>) => void },
) {
  setLiveRate(data);
  setOverrideRate(String(data.usdToSyp));
  setUsdToSyp(data.usdToSyp);
  setDemoUsdToSyp(data.usdToSyp);
  setDraft((prev) => ({
    ...prev,
    rateMode: data.mode,
    manualRate: data.mode === "manual" ? data.usdToSyp : prev.manualRate,
  }));
  app.saveSettings({
    rateMode: data.mode,
    ...(data.mode === "manual" ? { manualRate: data.usdToSyp } : {}),
  });
}

export function CurrencySettings(props: Record<string, any>) {
  const {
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
  } = props;
  return (
    <>
      {tab === "currencies" && (
        <>
          <section className="grid gap-3 rounded-2xl border bg-card p-4">
            <h2 className="font-black">{t("settings.tabCurrencies")}</h2>
            <Field label={t("settings.baseCurrency")} htmlFor="base-currency">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled
                  className="min-h-10 flex-1 rounded-xl border bg-primary text-xs font-bold text-primary-foreground"
                >
                  {currencySymbol("USD")}
                </button>
                <button
                  type="button"
                  disabled
                  className="min-h-10 flex-1 rounded-xl border bg-surface text-xs font-bold text-muted-foreground"
                >
                  {currencySymbol("SYP")}
                </button>
              </div>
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
                  {currencySymbol(currency)}
                </label>
              ))}
            </div>
          </section>

          <section className="grid gap-2 rounded-2xl border bg-card p-4">
            <h2 className="font-black">{t("settings.rate")}</h2>
            <p className="text-[11px] text-muted-foreground">{t("settings.rateSellHint")}</p>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-surface-muted px-2.5 py-1 font-bold">
                {(() => {
                  const shown = liveRate?.usdToSyp || USD_TO_SYP;
                  if (!(shown > 0)) return t("settings.rateMissing");
                  return (
                    <>
                      1 USD ={" "}
                      <span className="ltr-iso">
                        {new Intl.NumberFormat("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }).format(shown)}
                      </span>{" "}
                      ل.س
                    </>
                  );
                })()}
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
                : (liveRate?.source ?? DEMO_RATE_SOURCE.ar)}{" "}
              · {t("settings.rateUpdated")}:{" "}
              {liveRate?.updatedAt ? app.date(liveRate.updatedAt, true) : "—"}
            </p>

            {draft.rateMode !== "manual" && (
              <Button
                variant="outline"
                className="h-10 w-fit rounded-xl"
                onClick={() => {
                  api
                    .refreshRate()
                    .then((data) => {
                      applyStoredRate(data, setLiveRate, setOverrideRate, setDraft, app);
                      toast.success(t("editor.rateHint"));
                    })
                    .catch(() => {
                      toast.error(t("editor.uploadFailed"));
                    });
                }}
              >
                {t("settings.rateRefresh")}
              </Button>
            )}

            <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-surface px-3 text-sm font-bold">
              {t("settings.rateOverride")}
              <Switch
                checked={draft.rateMode === "manual"}
                onCheckedChange={(checked) => {
                  if (checked) {
                    const value = Number(overrideRate) || liveRate?.usdToSyp || USD_TO_SYP;
                    if (!(value > 0)) {
                      toast.error(t("settings.rateMissing"));
                      return;
                    }
                    api
                      .saveRate({ mode: "manual", usdToSyp: value })
                      .then((data) => {
                        applyStoredRate(data, setLiveRate, setOverrideRate, setDraft, app);
                        toast.success(t("common.done"));
                      })
                      .catch(() => {
                        toast.error(t("editor.uploadFailed"));
                      });
                  } else {
                    api
                      .saveRate({ mode: "live" })
                      .then((data) => {
                        applyStoredRate(data, setLiveRate, setOverrideRate, setDraft, app);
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
                    onChange={(event) => setOverrideRate(event.target.value.replace(/[^\d.]/g, ""))}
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
                      api
                        .saveRate({ mode: "manual", usdToSyp: value })
                        .then((data) => {
                          applyStoredRate(data, setLiveRate, setOverrideRate, setDraft, app);
                          toast.success(t("common.done"));
                        })
                        .catch(() => {
                          toast.error(t("editor.uploadFailed"));
                        });
                    }}
                  >
                    {t("common.save")}
                  </Button>
                  <Button
                    variant="outline"
                    className="h-10 rounded-xl"
                    onClick={() => {
                      api
                        .saveRate({ mode: "live" })
                        .then((data) => {
                          applyStoredRate(data, setLiveRate, setOverrideRate, setDraft, app);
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
    </>
  );
}
