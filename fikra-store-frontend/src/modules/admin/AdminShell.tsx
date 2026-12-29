import { AppLink, useAppNavigate, useAppLocation } from "@/shared/navigation";
import {
  Handshake,
  Home,
  LockKeyhole,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Tags,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { StoreTheme } from "@/shared/brand/StoreTheme";
import { storefrontUrl } from "@/shared/lib/storefront-url";
import { Button } from "@/shared/ui/button";
import { AdminHeader } from "@/modules/admin/shell/admin-header";
import { AdminFrame } from "@/modules/admin/shell/admin-frame";

type NavItem = {
  to: string;
  labelKey: string;
  Icon: typeof Home;
  exact?: boolean;
  badge?: boolean;
  /** Highlight when pathname matches or starts with this prefix (e.g. settings sub-routes). */
  activePrefix?: string;
};

/**
 * Sidebar navigation, grouped by what the shop owner is doing.
 * A group without a label key (الرئيسية) sits at the top without a heading.
 */
const navGroups: { labelKey?: string; items: NavItem[] }[] = [
  {
    items: [{ to: "/admin", labelKey: "admin.navHome", Icon: Home, exact: true }],
  },
  {
    labelKey: "admin.groupSales",
    items: [
      { to: "/admin/orders", labelKey: "admin.navOrders", Icon: ShoppingBag, badge: true },
      { to: "/admin/customers", labelKey: "admin.navCustomers", Icon: Users },
      { to: "/admin/merchants", labelKey: "admin.navMerchants", Icon: Store },
      { to: "/admin/marketers", labelKey: "admin.navMarketers", Icon: Handshake },
    ],
  },
  {
    labelKey: "admin.groupCatalog",
    items: [
      { to: "/admin/categories", labelKey: "admin.navCategories", Icon: Tags },
      { to: "/admin/products", labelKey: "admin.navProducts", Icon: Package },
    ],
  },
  {
    labelKey: "admin.groupStore",
    items: [
      {
        to: "/admin/settings",
        activePrefix: "/admin/settings",
        labelKey: "admin.navSettings",
        Icon: Settings,
      },
    ],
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
  newOrders,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  newOrders: number;
  onNavigate?: (() => void) | undefined;
}) {
  const app = useApp();
  const { to, labelKey, Icon, badge } = item;
  const label = app.t(labelKey);
  return (
    <AppLink
      href={to}
      onClick={onNavigate}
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
      {!collapsed && badge && newOrders > 0 && (
        <span className="ltr-iso ms-auto grid min-w-6 place-items-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-black text-primary-foreground">
          {newOrders}
        </span>
      )}
      {collapsed && badge && newOrders > 0 && (
        <span
          className="ltr-iso absolute inset-e-1.5 top-1.5 size-2 rounded-full bg-primary"
          aria-hidden
        />
      )}
    </AppLink>
  );
}

function Sidebar({
  onNavigate,
  collapsed = false,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const app = useApp();
  const { pathname } = useAppLocation();
  const newOrders = app.orders.filter((order) => order.status === "new").length;

  const isActive = (item: NavItem) => {
    if (item.activePrefix) {
      return pathname === item.activePrefix || pathname.startsWith(`${item.activePrefix}/`);
    }
    return item.exact
      ? pathname === item.to
      : pathname === item.to || pathname.startsWith(`${item.to}/`);
  };

  return (
    <nav
      aria-label={app.t("admin.area")}
      className={cn("grid content-start", collapsed ? "gap-1.5 px-2 py-3" : "gap-4 p-3")}
    >
      {navGroups.map((group, index) => (
        <div key={group.labelKey ?? `group-${index}`} className="grid gap-1">
          {group.labelKey &&
            (collapsed ? (
              index > 0 && <hr className="mx-2 mb-1.5 border-t" aria-hidden />
            ) : (
              <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground/70">
                {app.t(group.labelKey)}
              </p>
            ))}
          {group.items.map((item) => (
            <NavRow
              key={item.to}
              item={item}
              active={isActive(item)}
              collapsed={collapsed}
              newOrders={newOrders}
              onNavigate={onNavigate}
            />
          ))}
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
  /**
   * Keep the title, actions and filters in place and let the page body scroll
   * in its own box. The page must fill the viewport to do this.
   */
  fill?: boolean;
}) {
  const app = useApp();
  const { t } = app;
  const navigate = useAppNavigate();
  const [mobileNav, setMobileNav] = useState(false);
  const [navCollapsedByUser, setNavCollapsedByUser] = useState(false);
  const collapsed = navCollapsedByUser || Boolean(navCollapsed);
  const newOrders = app.orders.filter((order) => order.status === "new");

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
        <AdminHeader {...{ app, navigate, setMobileNav, t }} />

        <AdminFrame
          {...{
            Sidebar,
            action,
            app,
            breadcrumb,
            children,
            collapsed,
            description,
            fill,
            mobileNav,
            setMobileNav,
            setNavCollapsedByUser,
            t,
            title,
            wide,
            nowrapTitle,
            backHref,
          }}
        />
      </div>
    </StoreTheme>
  );
}
