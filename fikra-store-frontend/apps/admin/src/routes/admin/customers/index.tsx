import { createFileRoute, redirect } from "@tanstack/react-router";
import { PRICE_TIERS, type PriceTier } from "@/shared/lib/mock";
import { useState } from "react";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { phoneDigits } from "@/shared/lib/phone";
import { AdminPage } from "@/modules/admin/AdminPage";
import { FilterRow, FilterSelect } from "@/shared/ui/filter-select";
import { SelectItem } from "@/shared/ui/select";
import { CustomerPanel } from "@/modules/admin/customers/customer-panel";
import { MerchantApplications } from "@/modules/admin/customers/merchant-applications";
import { RecordWorkspace } from "@/modules/admin/record-workspace";

export const Route = createFileRoute("/admin/customers/")({
  validateSearch: (search: Record<string, unknown>): { customer?: string } => {
    const customer = search["customer"];
    return typeof customer === "string" && customer ? { customer } : {};
  },
  beforeLoad: ({ location }) => {
    const application = new URLSearchParams(location.searchStr).get("application");
    if (application) {
      throw redirect({
        to: "/admin/merchants",
        search: { application },
      });
    }
  },
  head: () => ({ meta: [{ title: "الزبائن | إدارة المتجر" }] }),
  component: CustomersPage,
});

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

function CustomersPage() {
  const app = useApp();
  const { t } = app;
  const { customer: selectedCustomer } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState("");
  const [tier, setTier] = useAdminPref<PriceTier | "all">("customers.tier", "all");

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

  const customer = app.customers.find((item) => item.id === selectedCustomer) ?? null;
  const panelOpen = Boolean(customer);

  const openCustomer = (id: string) => {
    void navigate({ to: "/admin/customers", search: { customer: id } });
  };
  const closePanel = () => {
    void navigate({ to: "/admin/customers", search: {} });
  };
  const activeFilterCount = tier !== "all" ? 1 : 0;
  const clearFilters = () => setTier("all");

  return (
    <AdminPage
      title={t("customers.title")}
      navCollapsed={panelOpen}
      search={{ value: q, onChange: setQ, placeholder: t("customers.search") }}
      activeFilterCount={activeFilterCount}
      onClearFilters={clearFilters}
      toolbar={
        <FilterRow>
          <FilterSelect
            value={tier === "all" ? "" : tier}
            onValueChange={(value) => setTier((value || "all") as PriceTier | "all")}
            placeholder={t("customers.tier")}
            label={tier === "all" ? t("customers.tier") : tierLabel(t, tier)}
          >
            <SelectItem value="all">{t("customers.tierAll")}</SelectItem>
            {PRICE_TIERS.map((value) => (
              <SelectItem key={value} value={value}>
                {tierLabel(t, value)}
              </SelectItem>
            ))}
          </FilterSelect>
        </FilterRow>
      }
    >
      <RecordWorkspace
        open={panelOpen}
        isRtl={app.isRtl}
        panel={
          customer ? (
            <CustomerPanel key={customer.id} customer={customer} onClose={closePanel} />
          ) : null
        }
      >
        <MerchantApplications
          TierBadge={TierBadge}
          app={app}
          customers={customers}
          onOpenCustomer={openCustomer}
          selectedCustomer={selectedCustomer}
          t={t}
          tier={tier}
        />
      </RecordWorkspace>
    </AdminPage>
  );
}
