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
import { LOGO_SRC, LOGO_LIGHT_SRC, LOGO_DARK_SRC } from "@/modules/storefront/components/Chrome";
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

export function Settings_adminPart1(props: Record<string, any>) {
  const { clearImage, draft, logoUploading, patch, t, tab, uploadImage } = props;
  const app = useApp();
  const isBrand = app.theme.palette === "brand";
  const darkMode = app.theme.mode === "dark";
  const logoSrc = draft.logo ?? (isBrand ? (darkMode ? LOGO_DARK_SRC : LOGO_LIGHT_SRC) : LOGO_SRC);
  return (
    <>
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
                    <span
                      className={cn(
                        "grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl shadow-card",
                        isBrand ? "" : "bg-logo-tile ring-1 ring-black/10 dark:ring-white/20",
                      )}
                    >
                      <img
                        src={logoSrc}
                        alt={t("settings.logo")}
                        className="size-[78%] object-contain"
                        style={{ aspectRatio: "1 / 1", objectFit: "contain", maxHeight: "100%" }}
                      />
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
                </div>
              </div>
            </section>
          )}
    </>
  );
}
