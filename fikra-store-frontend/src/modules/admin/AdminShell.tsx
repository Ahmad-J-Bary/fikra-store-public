import { AppLink, useAppLocation } from "@/shared/navigation";
import { LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { StoreTheme } from "@/shared/brand/StoreTheme";
import { storefrontUrl } from "@/shared/lib/storefront-url";
import { Button } from "@/shared/ui/button";
import { AdminHeader } from "@/modules/admin/shell/admin-header";
import { AdminFrame } from "@/modules/admin/shell/admin-frame";
import { AdminBottomNav } from "@/modules/admin/shell/admin-bottom-nav";
import {
  adminNavItems,
  isAdminNavActive,
  type AdminNavItem,
  type AdminNavKey,
} from "@/modules/admin/shell/admin-nav";
import { useAdminNavBadges } from "@/modules/admin/shell/use-admin-nav-badges";

/** Desktop sidebar groups. The mobile bottom bar uses the same flat item list. */
const sidebarGroups: { labelKey?: string; keys: AdminNavKey[] }[] = [
  { keys: ["home"] },
  {
    labelKey: "admin.groupSales",
    keys: ["orders", "customers", "joinRequests"],
  },
  {
    labelKey: "admin.groupCatalog",
    keys: ["categories", "products"],
  },
];

export function AdminGuard() {
  const app = useApp();
  const { t } = app;
  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="grid size-16 place-items-center rounded-3xl bg-surface-muted">
        <LockKeyhole className="size-7 text-muted-foreground" aria-hidden />
      </span>
      <h1 className="text-2xl font-black">{t("auth.guardTitle")}</h1>
      <p className="text-sm text-muted-foreground">{t("auth.guardBody")}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <AppLink href="/admin/login">{t("common.signIn")}</AppLink>
        </Button>
        <Button variant="ghost" asChild>
          <a href={storefrontUrl("/")}>{t("common.viewStore")}</a>
        </Button>
      </div>
    </div>
  );
}

function NavRow({
  item,
  active,
  collapsed,
  count,
}: {
  item: AdminNavItem;
  active: boolean;
  collapsed: boolean;
  count: number;
}) {
  const app = useApp();
  const label = app.t(item.labelKey);
  const Icon = item.Icon;
  return (
    <AppLink
      href={item.href}
      title={collapsed ? label : undefined}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-11 items-center rounded-xl text-sm font-bold transition",
        collapsed ? "justify-center px-0" : "gap-2.5 px-3",
        active
          ? "bg-accent text-accent-foreground shadow-card"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4.5 shrink-0" aria-hidden />
      {!collapsed && <span className="truncate">{label}</span>}
      {!collapsed && count > 0 && (
        <span className="ltr-iso ms-auto grid min-w-6 place-items-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-black text-primary-foreground">
          {count}
        </span>
      )}
      {collapsed && count > 0 && (
        <span
          className="ltr-iso absolute inset-e-1.5 top-1.5 size-2 rounded-full bg-primary"
          aria-hidden
        />
      )}
    </AppLink>
  );
}

function Sidebar({ collapsed = false }: { collapsed?: boolean }) {
  const app = useApp();
  const { pathname } = useAppLocation();
  const { newOrders, pendingJoin } = useAdminNavBadges();
  const itemsByKey = new Map(adminNavItems.map((item) => [item.key, item]));

  return (
    <nav
      aria-label={app.t("admin.area")}
      className={cn("grid content-start", collapsed ? "gap-1.5 px-2 py-3" : "gap-4 p-3")}
    >
      {sidebarGroups.map((group, index) => (
        <div key={group.labelKey ?? `group-${index}`} className="grid gap-1">
          {group.labelKey &&
            (collapsed ? (
              index > 0 && <hr className="mx-2 mb-1.5 border-t" aria-hidden />
            ) : (
              <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground/70">
                {app.t(group.labelKey)}
              </p>
            ))}
          {group.keys.map((key) => {
            const item = itemsByKey.get(key);
            if (!item) return null;
            const count =
              item.badge === "orders" ? newOrders : item.badge === "join" ? pendingJoin : 0;
            return (
              <NavRow
                key={item.key}
                item={item}
                active={isAdminNavActive(item, pathname)}
                collapsed={collapsed}
                count={count}
              />
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({
  title,
  description,
  action,
  breadcrumb,
  children,
  wide,
  navCollapsed,
  fill,
  nowrapTitle,
  backHref,
  listHeader,
  headerTabs,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  breadcrumb?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  /** Compress the navigation to an icon rail, e.g. while a side panel is open. */
  navCollapsed?: boolean;
  /** Keep the title and the opposite controls on one row, even on a phone. */
  nowrapTitle?: boolean;
  /** When set, shows a back control before the page title (e.g. settings sub-pages). */
  backHref?: string;
  listHeader?: ReactNode;
  headerTabs?: ReactNode;
  /**
   * Keep the title, actions and filters in place and let the page body scroll
   * in its own box. The page must fill the viewport to do this.
   */
  fill?: boolean;
}) {
  const app = useApp();

  if (app.role !== "admin") {
    return (
      <StoreTheme>
        <div data-surface="admin" className="min-h-screen bg-background text-foreground">
          <AdminGuard />
        </div>
      </StoreTheme>
    );
  }

  return (
    <StoreTheme>
      <div
        data-surface="admin"
        className={cn(
          "flex flex-col bg-background text-foreground",
          fill ? "h-dvh overflow-hidden" : "min-h-screen",
        )}
      >
        <AdminHeader />

        <AdminFrame
          {...{
            Sidebar,
            action,
            breadcrumb,
            children,
            description,
            fill,
            navCollapsed,
            listHeader,
            headerTabs,
            nowrapTitle,
            title,
            wide,
            backHref,
          }}
        />

        <AdminBottomNav />
      </div>
    </StoreTheme>
  );
}
