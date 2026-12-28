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

export type Tab =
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
  | "marketers"
  | "security";

export const fixedOrder: SectionKey[] = [
  "hero",
  "categories",
  "featured",
  "offers",
  "new",
  "about",
];
export const sectionKeyMap: Record<SectionKey, string> = {
  hero: "banners.secHero",
  categories: "banners.secCategories",
  featured: "banners.secFeatured",
  offers: "banners.secOffers",
  new: "banners.secNew",
  about: "banners.secAbout",
};

export const settingsSectionKeys = [
  "profile",
  "currencies",
  "cities",
  "contact",
  "hours",
  "invoice",
  "policies",
  "sharing",
  "ordering",
  "appearance",
  "banners",
  "sections",
  "marketers",
  "security",
] as const satisfies readonly Tab[];

export function isSettingsSection(value: string): value is Tab {
  return (settingsSectionKeys as readonly string[]).includes(value);
}

export function settingsSectionPath(key: Tab) {
  return `/admin/settings/${key}`;
}

export const tabs: { key: Tab; label: string }[] = [
  { key: "profile", label: "settings.tabProfile" },
  { key: "currencies", label: "settings.tabCurrencies" },
  { key: "cities", label: "settings.tabCities" },
  { key: "contact", label: "settings.tabContact" },
  { key: "hours", label: "settings.tabHours" },
  { key: "invoice", label: "settings.tabInvoice" },
  { key: "policies", label: "settings.tabPolicies" },
  { key: "sharing", label: "settings.tabSharing" },
  { key: "ordering", label: "settings.tabOrdering" },
  { key: "appearance", label: "admin.navAppearance" },
  { key: "banners", label: "admin.navBanners" },
  { key: "sections", label: "banners.sections" },
  { key: "marketers", label: "settings.tabMarketers" },
  { key: "security", label: "admin.navSecurity" },
];

export function A4Preview({ settings }: { settings: StoreSettings }) {
  const app = useApp();
  const { t } = app;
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
          <p className="text-[11px] font-black uppercase">فاتورة</p>
          <p className="ltr-iso">{order?.invoice?.no ?? `${settings.invoicePrefix}-2026-0001`}</p>
        </div>
      </div>
      <table className="mt-2 w-full">
        <tbody>
          {(order?.lines ?? []).slice(0, 3).map((line) => (
            <tr key={line.productId} className="border-b border-gray-100">
              <td className="py-1">{line.name.ar}</td>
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
        {t("currency.USD")}
      </p>
      <p className="mt-2 text-[8px] text-gray-500">{settings.invoiceFooter}</p>
    </div>
  );
}
