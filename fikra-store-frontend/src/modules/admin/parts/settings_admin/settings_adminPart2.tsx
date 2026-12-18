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
  DEMO_RATE_UPDATED,
  DEMO_USD_TO_SYP,
  setUsdToSyp,
  setDemoUsdToSyp,
} from "@/shared/lib/store-config";
import { formatAmount } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { AdminShell } from "@/modules/admin/AdminShell";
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

export function Settings_adminPart2(props: Record<string, any>) {
  const { app, draft, liveRate, overrideRate, patch, setDraft, setLiveRate, setOverrideRate, t, tab } = props;
  return (
    <>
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
                    : (liveRate?.source ?? DEMO_RATE_SOURCE.ar)}{" "}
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
    </>
  );
}
