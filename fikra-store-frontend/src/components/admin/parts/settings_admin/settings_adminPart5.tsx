// @ts-nocheck
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Plus, Save, Trash2, Upload } from "lucide-react";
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
import { LOGO_SRC } from "@/components/store/Chrome";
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
import { fixedOrder, sectionKeyMap, tabs, A4Preview } from "@/components/admin/settings-shared";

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
