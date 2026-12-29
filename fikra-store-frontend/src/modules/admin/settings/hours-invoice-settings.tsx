// @ts-nocheck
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
import { AppearanceContent } from "@/routes/admin/appearance";
import { BannersContent } from "@/routes/admin/banners";
import { Field } from "@/shared/kit";
import { sanitizeIntlPhoneInput } from "@/shared/lib/phone";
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

export function HoursInvoiceSettings(props: Record<string, any>) {
  const { app, draft, patch, setPolicyPreview, t, tab } = props;
  return (
    <>
{tab === "hours" && (
            <section className="grid gap-3 rounded-2xl border bg-card p-4">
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
            <section className="grid gap-3 rounded-2xl border bg-card p-4">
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
                    onChange={(event) =>
                      patch({ phone: sanitizeIntlPhoneInput(event.target.value) })
                    }
                    className="ltr-iso h-11"
                    inputMode="tel"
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
            <section className="grid gap-3 rounded-2xl border bg-card p-4">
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
            <section className="grid gap-3 rounded-2xl border bg-card p-4">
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
            <section className="grid gap-3 rounded-2xl border bg-card p-4">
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
    </>
  );
}
