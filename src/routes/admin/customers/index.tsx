import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Search, Users } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/lib/app-state";
import { AdminShell } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/kit";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/admin/customers/")({
  head: () => ({ meta: [{ title: "العملاء | إدارة المتجر" }] }),
  component: CustomersPage,
});

function CustomersPage() {
  const app = useApp();
  const { t } = app;
  const [q, setQ] = useState("");

  const customers = app.customers.filter((customer) => {
    if (!q.trim()) return true;
    const needle = q.trim().toLowerCase();
    return customer.name.toLowerCase().includes(needle) || customer.phone.includes(needle);
  });

  return (
    <AdminShell
      title={t("customers.title")}
      description={t("customers.body")}
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <ChevronLeft className="size-3" aria-hidden />
          <span className="font-bold text-foreground">{t("customers.title")}</span>
        </nav>
      }
      wide
      action={
        <label className="relative w-full min-w-56 sm:w-72">
          <span className="sr-only">{t("customers.search")}</span>
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder={t("customers.search")}
            className="h-11 ps-9"
          />
        </label>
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
          <div className="mt-3 hidden overflow-x-auto rounded-2xl border bg-card md:block">
            <table className="admin-table w-full min-w-[640px] text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    t("common.name"),
                    t("common.phone"),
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

          <ul className="mt-3 grid gap-2 md:hidden">
            {customers.map((customer) => {
              const orders = app.orders.filter((order) => order.customerPhone === customer.phone);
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
                    <span className="text-xs font-bold text-muted-foreground">
                      <span className="ltr-iso">{orders.length}</span> {t("customers.ordersCount")}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </AdminShell>
  );
}
