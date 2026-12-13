import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Boxes, Package, Palette, Share2, ShoppingBag, Users } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { AdminShell } from "@/components/admin/AdminShell";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "لوحة المتجر | متجر فكرة" }] }),
  component: AdminHome,
});

const statusIcons: Record<OrderStatus, string> = {
  new: "bg-info-soft text-info",
  confirmed: "bg-accent text-accent-foreground",
  preparing: "bg-warning-soft text-warning",
  ready: "bg-success-soft text-success",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-danger-soft text-danger",
};

function StatCard({
  label,
  note,
  value,
  Icon,
  tone,
}: {
  label: string;
  note?: string;
  value: number;
  Icon: typeof Package;
  tone: string;
}) {
  return (
    <>
      <span className={cn("grid size-11 place-items-center rounded-2xl", tone)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="ltr-iso mt-3 block text-3xl font-black leading-none">{value}</span>
      <span className="mt-1 flex items-center gap-1.5 text-sm font-bold">{label}</span>
      {note && <span className="text-[11px] text-muted-foreground">{note}</span>}
    </>
  );
}

function AdminHome() {
  const app = useApp();
  const { t } = app;

  const newOrders = app.orders.filter((order) => order.status === "new").length;
  const preparing = app.orders.filter((order) => order.status === "preparing").length;
  const drafts = app.products.filter((product) => product.status === "draft");
  const totalOrders = Math.max(app.orders.length, 1);

  return (
    <AdminShell
      title={t("admin.navHome")}
      description={t("admin.greetingBody")}
      fill
      action={
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold",
              app.storeStatus === "active"
                ? "bg-success-soft text-success"
                : app.storeStatus === "paused"
                  ? "bg-warning-soft text-warning"
                  : "bg-danger-soft text-danger",
            )}
          >
            <span className="size-1.5 rounded-full bg-current" aria-hidden />
            {t(
              app.storeStatus === "active"
                ? "status.storeActive"
                : app.storeStatus === "paused"
                  ? "status.storePaused"
                  : "status.storeUnavailable",
            )}
          </span>
          <span className="text-sm font-bold text-muted-foreground">{t("admin.greeting")}</span>
        </div>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pe-1 lg:overflow-hidden">
        <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
          <Link
            to="/admin/orders"
            search={{ status: "new" }}
            className="rounded-3xl border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <StatCard
              label={t("admin.newOrders")}
              value={newOrders}
              Icon={ShoppingBag}
              tone="bg-info-soft text-info"
            />
          </Link>
          <Link
            to="/admin/orders"
            search={{ status: "preparing" }}
            className="rounded-3xl border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <StatCard
              label={t("status.preparing")}
              value={preparing}
              Icon={Package}
              tone="bg-warning-soft text-warning"
            />
          </Link>
          <Link
            to="/admin/products"
            search={{ status: "active" }}
            className="rounded-3xl border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <StatCard
              label={t("admin.navProducts")}
              note={t("status.active")}
              value={app.activeProducts.length}
              Icon={Boxes}
              tone="bg-accent text-accent-foreground"
            />
          </Link>
          <Link
            to="/admin/customers"
            className="rounded-3xl border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <StatCard
              label={t("admin.navCustomers")}
              value={app.customers.length}
              Icon={Users}
              tone="bg-success-soft text-success"
            />
          </Link>
        </div>

        <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[minmax(0,1fr)]">
          <div className="grid content-start gap-4 lg:min-h-0 lg:overflow-y-auto">
            <section className="rounded-3xl border bg-card">
              <div className="flex items-center justify-between gap-2 border-b p-4">
                <h2 className="font-black">{t("admin.recentOrders")}</h2>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
                >
                  {t("admin.viewAllOrders")}
                  <ArrowLeft className="size-3.5" aria-hidden />
                </Link>
              </div>
              <ul className="divide-y">
                {app.orders.slice(0, 5).map((order) => (
                  <li key={order.no}>
                    <Link
                      to="/admin/orders/$orderNo"
                      params={{ orderNo: order.no }}
                      className="flex min-h-14 items-center gap-2 px-4 py-2 transition hover:bg-muted"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-muted">
                        <ShoppingBag className="size-4 text-muted-foreground" aria-hidden />
                      </span>
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className="ltr-iso text-xs font-black">{order.no}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {order.customerName}
                        </span>
                      </span>
                      <span className="hidden text-xs text-muted-foreground sm:block">
                        {app.date(order.createdAt)}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold",
                          statusIcons[order.status],
                        )}
                      >
                        {t(`status.${order.status}`)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-3xl border bg-card p-4">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <h2 className="font-black">{t("admin.ordersByStatus")}</h2>
                <span className="text-[11px] text-muted-foreground">
                  {t("admin.ordersByStatusBody")}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ORDER_STATUSES.map((status) => {
                  const count = app.orders.filter((order) => order.status === status).length;
                  return (
                    <Link
                      key={status}
                      to="/admin/orders"
                      search={{ status }}
                      className="group rounded-2xl border bg-surface p-3 transition hover:shadow-card"
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="ltr-iso text-2xl font-black">{count}</span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            statusIcons[status],
                          )}
                        >
                          {t(`status.${status}`)}
                        </span>
                      </span>
                      <span
                        className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted"
                        aria-hidden
                      >
                        <span
                          className={cn("block h-full rounded-full", statusIcons[status])}
                          style={{ width: `${Math.round((count / totalOrders) * 100)}%` }}
                        />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="grid content-start gap-4 lg:min-h-0 lg:overflow-y-auto lg:pe-1">
            <section className="rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("admin.quickActions")}</h2>
              <div className="mt-3 grid gap-2">
                <Link
                  to="/admin/products/new"
                  className="flex min-h-11 items-center gap-2 rounded-2xl bg-primary px-3 text-sm font-extrabold text-primary-foreground transition hover:bg-primary-hover"
                >
                  <Package className="size-4" aria-hidden />
                  {t("admin.addProduct")}
                </Link>
                <Link
                  to="/admin/settings"
                  className="flex min-h-11 items-center gap-2 rounded-2xl border bg-surface px-3 text-sm font-bold transition hover:bg-muted"
                >
                  <Palette className="size-4" aria-hidden />
                  {t("admin.navSettings")}
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText("https://fikra.store");
                      toast.success(t("admin.shareCopied"));
                    } catch {
                      toast.error(t("common.error"));
                    }
                  }}
                  className="flex min-h-11 items-center gap-2 rounded-2xl border bg-surface px-3 text-sm font-bold transition hover:bg-muted"
                >
                  <Share2 className="size-4" aria-hidden />
                  {t("admin.shareLink")}
                </button>
                <Link
                  to="/"
                  className="flex min-h-11 items-center gap-2 rounded-2xl border bg-surface px-3 text-sm font-bold transition hover:bg-muted"
                >
                  <ArrowLeft className="size-4" aria-hidden />
                  {t("common.viewStore")}
                </Link>
              </div>
            </section>

            <section className="hero-glow rounded-3xl border bg-card p-4">
              <h2 className="font-black">{t("admin.drafts")}</h2>
              <p className="mt-1 flex items-baseline gap-1.5">
                <span className="ltr-iso text-3xl font-black">{drafts.length}</span>
                <span className="text-xs text-muted-foreground">{t("media.products")}</span>
              </p>
              <Link
                to="/admin/products"
                search={{ status: "draft" }}
                className="mt-2 inline-flex min-h-10 items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                {t("common.viewAll")}
                <ArrowLeft className="size-3.5" aria-hidden />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </AdminShell>
  );
}
