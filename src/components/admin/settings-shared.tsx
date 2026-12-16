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

export type Tab =
  | "profile"
  | "currencies"
  | "contact"
  | "hours"
  | "invoice"
  | "policies"
  | "sharing"
  | "ordering"
  | "appearance"
  | "banners"
  | "sections";


export const fixedOrder: SectionKey[] = ["hero", "categories", "featured", "offers", "new", "about"];
export const sectionKeyMap: Record<SectionKey, string> = {
  hero: "banners.secHero",
  categories: "banners.secCategories",
  featured: "banners.secFeatured",
  offers: "banners.secOffers",
  new: "banners.secNew",
  about: "banners.secAbout",
};

export const tabs: { key: Tab; label: string }[] = [
  { key: "profile", label: "settings.tabProfile" },
  { key: "currencies", label: "settings.tabCurrencies" },
  { key: "contact", label: "settings.tabContact" },
  { key: "hours", label: "settings.tabHours" },
  { key: "invoice", label: "settings.tabInvoice" },
  { key: "policies", label: "settings.tabPolicies" },
  { key: "sharing", label: "settings.tabSharing" },
  { key: "ordering", label: "settings.tabOrdering" },
  { key: "appearance", label: "admin.navAppearance" },
  { key: "banners", label: "admin.navBanners" },
  { key: "sections", label: "banners.sections" },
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
              <td className="py-1">{line.name[app.lang]}</td>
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

