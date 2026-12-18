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

export function Settings_adminPart3(props: Record<string, any>) {
  const { addSocial, draft, iconUploading, patch, patchSocial, removeSocial, t, tab, uploadSocialIcon } = props;
  return (
    <>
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
    </>
  );
}
