import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, UserCheck, Users } from "lucide-react";
import { PRICE_TIERS, type PriceTier } from "@/shared/lib/mock";
import { useState } from "react";
import { toast } from "sonner";
import type { MerchantApplication } from "@/shared/lib/api";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { phoneDigits } from "@/shared/lib/phone";
import { waLink } from "@/shared/lib/format";
import { AdminPage } from "@/modules/admin/AdminPage";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { ConfirmDialog, EmptyState } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Index_customersPart1 } from "@/modules/admin/parts/index_customers/index_customersPart1";
import { Index_customersPart2 } from "@/modules/admin/parts/index_customers/index_customersPart2";

export const Route = createFileRoute("/admin/customers/")({
  head: () => ({ meta: [{ title: "الزبائن | إدارة المتجر" }] }),
  component: CustomersPage,
});

function digits(value: string) {
  return value.replace(/\D/g, "");
}

function tierLabel(t: (key: string) => string, tier: PriceTier) {
  return tier === "wholesale"
    ? t("customers.tierWholesale")
    : tier === "half"
      ? t("customers.tierHalf")
      : t("customers.tierRetail");
}

function TierBadge({ tier }: { tier: PriceTier }) {
  const { t } = useApp();
  const tone =
    tier === "wholesale"
      ? "bg-success-soft text-success"
      : tier === "half"
        ? "bg-accent text-accent-foreground"
        : "bg-muted text-muted-foreground";
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>
      {tierLabel(t, tier)}
    </span>
  );
}

function AppStatusBadge({ status }: { status: MerchantApplication["status"] }) {
  const { t } = useApp();
  const tone =
    status === "approved"
      ? "bg-success-soft text-success"
      : status === "rejected"
        ? "bg-danger-soft text-danger"
        : "bg-accent text-accent-foreground";
  const label =
    status === "approved"
      ? t("customers.applicationApproved")
      : status === "rejected"
        ? t("customers.applicationRejected")
        : t("customers.applicationPending");
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tone}`}>{label}</span>;
}

function CustomersPage() {
  const app = useApp();
  const { t } = app;
  const [q, setQ] = useState("");
  const [tier, setTier] = useAdminPref<PriceTier | "all">("customers.tier", "all");
  const [tab, setTab] = useAdminPref<"customers" | "applications">("customers.tab", "customers");
  const [rejectTarget, setRejectTarget] = useState<MerchantApplication | null>(null);

  const pendingApplications = app.merchantApplications.filter(
    (item) => item.status === "pending",
  ).length;

  const customers = app.customers
    .filter((customer) => {
      if (tier === "all") return true;
      return (app.priceTiers[phoneDigits(customer.phone)] ?? "retail") === tier;
    })
    .filter((customer) => {
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return customer.name.toLowerCase().includes(needle) || customer.phone.includes(needle);
    });

  const approve = async (application: MerchantApplication, nextTier: "half" | "wholesale") => {
    const match = app.customers.find(
      (customer) => digits(customer.phone) === digits(application.phone),
    );
    try {
      await app.setCustomerTier(match?.phone ?? application.phone, nextTier);
      toast.success(t("customers.approveDone"));
    } catch {
      toast.error(t("common.error"));
    }
  };

  return (
    <AdminPage
      title={t("customers.title")}
      actions={
        <div className="flex shrink-0 gap-1 rounded-xl bg-surface-muted p-1">
          <button
            type="button"
            onClick={() => setTab("customers")}
            aria-pressed={tab === "customers"}
            className={`min-h-9 rounded-lg px-3 text-sm font-bold transition ${
              tab === "customers"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {t("customers.tabCustomers")}
          </button>
          <button
            type="button"
            onClick={() => setTab("applications")}
            aria-pressed={tab === "applications"}
            className={`min-h-9 rounded-lg px-3 text-sm font-bold transition ${
              tab === "applications"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {t("customers.tabApplications")}
            {pendingApplications > 0 && (
              <span className="ltr-iso ms-1.5 rounded-full bg-danger px-1.5 text-[10px] font-black text-on-danger">
                {pendingApplications}
              </span>
            )}
          </button>
        </div>
      }
      toolbar={
        tab === "customers" ? (
          <>
            <AdminSearch value={q} onChange={setQ} placeholder={t("customers.search")} />
            <Select
              value={tier === "all" ? "" : tier}
              onValueChange={(value) => setTier((value || "all") as PriceTier | "all")}
            >
              <SelectTrigger
                className="h-11 w-full min-w-0 rounded-xl border bg-surface sm:w-48"
                aria-label={t("customers.tier")}
              >
                <SelectValue placeholder={t("customers.tier")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("customers.tierAll")}</SelectItem>
                {PRICE_TIERS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {tierLabel(t, value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        ) : undefined
      }
    >
      <Index_customersPart1 {...{ AppStatusBadge, TierBadge, app, approve, customers, digits, setRejectTarget, t, tab, tier }} />

      <Index_customersPart2 {...{ app, rejectTarget, setRejectTarget, t }} />
    </AdminPage>
  );
}
