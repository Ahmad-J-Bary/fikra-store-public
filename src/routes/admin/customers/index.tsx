import { createFileRoute, Link } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { PRICE_TIERS, type PriceTier } from "@/lib/mock";
import { useState } from "react";
import { useAdminPref } from "@/lib/admin-prefs";
import { useApp } from "@/lib/app-state";
import { AdminPage } from "@/components/admin/AdminPage";
import { AdminSearch } from "@/components/admin/AdminToolbar";
import { EmptyState } from "@/components/kit";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/admin/customers/")({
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
  const [q, setQ] = useState("");
  const [tier, setTier] = useAdminPref<PriceTier | "all">("customers.tier", "all");

  const customers = app.customers
    .filter((customer) => {
      if (tier === "all") return true;
      return (app.priceTiers[customer.phone] ?? "retail") === tier;
    })
    .filter((customer) => {
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return customer.name.toLowerCase().includes(needle) || customer.phone.includes(needle);
    });

  return (
    <AdminPage
      title={t("customers.title")}
      toolbar={
        <>
          <AdminSearch value={q} onChange={setQ} placeholder={t("customers.search")} />
          <Select
            value={tier === "all" ? "" : tier}
            onValueChange={(value) => setTier((value || "all") as PriceTier | "all")}
          >
            <SelectTrigger className="h-11 w-full min-w-0 rounded-xl border bg-surface sm:w-48" aria-label={t("customers.tier")}>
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
      }
    >
      {customers.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            icon={<Users className="size-6" />}
            title={t("customers.empty")}
            body={t("customers.emptyBody")}
          />
        </div>
      ) : (
        <>
          <div className="mt-3 hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
            <table className="admin-table sticky-head w-full min-w-[640px] text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    t("common.name"),
                    t("common.phone"),
                    // The filter already shows the type, so the column is not needed.
                    ...(tier === "all" ? [t("customers.tier")] : []),
                    t("customers.ordersCount"),
                    t("customers.lastOrder"),
                  ].map((label) => (
                    <th key={label} className="px-3 py-2.5 text-start font-bold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => {
                  const orders = app.orders.filter(
                    (order) => order.customerPhone === customer.phone,
                  );
                  const last = orders[0];
                  const customerTier = app.priceTiers[customer.phone] ?? "retail";
                  return (
                    <tr key={customer.id} className="border-t hover:bg-surface-muted/60">
                      <td className="px-3 py-2.5">
                        <Link
                          to="/admin/customers/$id"
                          params={{ id: customer.id }}
                          className="font-bold underline-offset-4 hover:underline"
                        >
                          {customer.name}
                        </Link>
                      </td>
                      <td className="ltr-iso px-3 py-2.5 text-muted-foreground">
                        {customer.phone}
                      </td>
                      {tier === "all" && (
                        <td className="px-3 py-2.5">
                          <TierBadge tier={customerTier} />
                        </td>
                      )}
                      <td className="ltr-iso px-3 py-2.5">{orders.length}</td>
                      <td className="px-3 py-2.5 text-xs text-muted-foreground">
                        {last ? app.date(last.createdAt) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto md:hidden">
            {customers.map((customer) => {
              const orders = app.orders.filter((order) => order.customerPhone === customer.phone);
              const customerTier = app.priceTiers[customer.phone] ?? "retail";
              return (
                <li key={customer.id}>
                  <Link
                    to="/admin/customers/$id"
                    params={{ id: customer.id }}
                    className="flex items-center gap-3 rounded-2xl border bg-card p-3"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs font-black">
                      {customer.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{customer.name}</p>
                      <p className="ltr-iso text-xs text-muted-foreground">{customer.phone}</p>
                    </div>
                    <span className="grid justify-items-end gap-1 text-xs font-bold text-muted-foreground">
                      {tier === "all" && <TierBadge tier={customerTier} />}
                      <span>
                        <span className="ltr-iso">{orders.length}</span>{" "}
                        {t("customers.ordersCount")}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </AdminPage>
  );
}
