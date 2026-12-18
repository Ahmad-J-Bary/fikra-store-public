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

export function Settings_adminPart5(props: Record<string, any>) {
  const { app, t, tab } = props;
  return (
    <>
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
    </>
  );
}
