import type { MouseEvent, ReactNode } from "react";
import { Users } from "lucide-react";
import { phoneDigits } from "@/shared/lib/phone";
import type { Customer, PriceTier } from "@/shared/lib/mock";
import { cn } from "@/shared/lib/utils";
import { selectedRecordClass } from "@/modules/admin/record-workspace";
import { EmptyState } from "@/shared/kit";

function openFromRow(event: MouseEvent, open: () => void) {
  const target = event.target as HTMLElement;
  if (target.closest("button, a, input, select, [role='combobox'], [role='menuitem']")) return;
  open();
}

export function MerchantApplications({
  TierBadge,
  app,
  customers,
  onOpenCustomer,
  selectedCustomer,
  t,
  tier,
}: {
  TierBadge: (props: { tier: PriceTier }) => ReactNode;
  app: {
    orders: { customerPhone: string; createdAt: string }[];
    priceTiers: Record<string, PriceTier>;
    date: (value: string) => string;
  };
  customers: Customer[];
  onOpenCustomer: (id: string) => void;
  selectedCustomer?: string | undefined;
  t: (key: string) => string;
  tier: PriceTier | "all";
}) {
  if (customers.length === 0) {
    return (
      <div className="mt-3">
        <EmptyState
          icon={<Users className="size-6" />}
          title={t("customers.empty")}
          body={t("customers.emptyBody")}
        />
      </div>
    );
  }

  return (
    <>
      <div className="mt-3 hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
        <table className="admin-table sticky-head w-full min-w-160 text-sm">
          <thead className="bg-surface-muted text-xs text-muted-foreground">
            <tr>
              {[
                t("common.name"),
                t("common.phone"),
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
                (order) => phoneDigits(order.customerPhone) === phoneDigits(customer.phone),
              );
              const last = orders[0];
              const customerTier = app.priceTiers[phoneDigits(customer.phone)] ?? "retail";
              const selected = customer.id === selectedCustomer;
              return (
                <tr
                  key={customer.id}
                  aria-selected={selected}
                  onClick={(event) => openFromRow(event, () => onOpenCustomer(customer.id))}
                  className={cn(
                    "cursor-pointer border-t transition hover:bg-surface-muted/60",
                    selected && selectedRecordClass,
                  )}
                >
                  <td className="px-3 py-2.5">
                    <span className="font-bold">{customer.name}</span>
                  </td>
                  <td className="ltr-iso px-3 py-2.5 text-muted-foreground">{customer.phone}</td>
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
          const orders = app.orders.filter(
            (order) => phoneDigits(order.customerPhone) === phoneDigits(customer.phone),
          );
          const customerTier = app.priceTiers[phoneDigits(customer.phone)] ?? "retail";
          const selected = customer.id === selectedCustomer;
          return (
            <li key={customer.id}>
              <button
                type="button"
                onClick={() => onOpenCustomer(customer.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl border bg-card p-3 text-start",
                  selected && selectedRecordClass,
                )}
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
                    <span className="ltr-iso">{orders.length}</span> {t("customers.ordersCount")}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
