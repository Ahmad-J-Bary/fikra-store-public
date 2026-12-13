import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  ChevronLeft,
  ExternalLink,
  Home,
  LockKeyhole,
  LogOut,
  Menu,
  Moon,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Sun,
  Tags,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useApp } from "@/lib/app-state";
import { cn } from "@/lib/utils";
import { StoreTheme } from "@/components/theme/StoreTheme";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type NavItem = {
  to: string;
  labelKey: string;
  Icon: typeof Home;
  exact?: boolean;
  badge?: boolean;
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
      { to: "/admin/settings", labelKey: "admin.navSettings", Icon: Settings },
      { to: "/admin/security", labelKey: "admin.navSecurity", Icon: LockKeyhole },
      { to: "/admin/activity", labelKey: "admin.navActivity", Icon: Activity },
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
          <Link to="/admin/login">{t("common.signIn")}</Link>
        </Button>
        <Button variant="ghost" asChild>
          <Link to="/">{t("common.viewStore")}</Link>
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
    <Link
      to={to}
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
      <Icon className="size-[18px] shrink-0" aria-hidden />
      {!collapsed && <span className="truncate">{label}</span>}
      {!collapsed && badge && newOrders > 0 && (
        <span className="ltr-iso ms-auto grid min-w-6 place-items-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-black text-primary-foreground">
          {newOrders}
        </span>
      )}
      {collapsed && badge && newOrders > 0 && (
        <span
          className="ltr-iso absolute end-1.5 top-1.5 size-2 rounded-full bg-primary"
          aria-hidden
        />
      )}
    </Link>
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
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const newOrders = app.orders.filter((order) => order.status === "new").length;

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);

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
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  breadcrumb?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  /** Compress the navigation to an icon rail, e.g. while a side panel is open. */
  navCollapsed?: boolean;
  /**
   * Keep the title, actions and filters in place and let the page body scroll
   * in its own box. The page must fill the viewport to do this.
   */
  fill?: boolean;
}) {
  const app = useApp();
  const { t } = app;
  const navigate = useNavigate();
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
        {/* The header spans the full viewport width; the sidebar starts below it. */}
        <header
          data-chrome
          className="sticky top-0 z-40 flex h-16 w-full shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur sm:px-5"
        >
          <button
            type="button"
            onClick={() => setMobileNav(true)}
            aria-label={t("store.menu")}
            className="grid size-10 place-items-center rounded-xl border bg-surface md:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </button>

          <Link
            to="/admin"
            aria-label={t("admin.area")}
            className="flex min-w-0 items-center gap-2"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-card">
              <Store className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-black leading-tight">
                {t("app.name")}
              </span>
              <span className="hidden truncate text-[10px] font-bold text-muted-foreground sm:block">
                {t("admin.area")}
              </span>
            </span>
          </Link>

          <span className="hidden h-5 w-px bg-border sm:block" aria-hidden />

          <div className="ms-auto flex items-center gap-1.5">
            <Link
              to="/"
              className="hidden min-h-10 items-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-bold hover:bg-muted sm:inline-flex"
            >
              <ExternalLink className="size-4" aria-hidden />
              {t("common.viewStore")}
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={`${t("admin.notifications")} (${app.notificationsUnread})`}
                className="relative grid size-10 place-items-center rounded-xl border bg-surface hover:bg-muted"
              >
                <Bell className="size-5" aria-hidden />
                {app.notificationsUnread > 0 && (
                  <span className="ltr-iso absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[10px] font-black text-on-danger">
                    {app.notificationsUnread}
                  </span>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-72">
                <DropdownMenuLabel className="flex items-center justify-between gap-3">
                  <span>{t("admin.notifications")}</span>
                  {app.notificationsUnread > 0 && (
                    <button
                      type="button"
                      onClick={() => void app.markNotificationsRead().catch(() => {})}
                      className="text-[11px] font-bold text-primary hover:underline"
                    >
                      {t("admin.markAllRead")}
                    </button>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {app.notifications.length === 0 && (
                  <p className="px-2 py-3 text-xs text-muted-foreground">
                    {t("admin.noNotifications")}
                  </p>
                )}
                {app.notifications.slice(0, 6).map((item) => {
                  const orderNo = item.link.split("/").filter(Boolean).pop() ?? "";
                  const markRead = () => {
                    if (!item.read) void app.markNotificationsRead([item.id]).catch(() => {});
                  };
                  const label = (
                    <span className="grid gap-0.5">
                      <span className={cn("text-xs", item.read ? "font-bold" : "font-black")}>
                        {item.title[app.lang]}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {item.body[app.lang]}
                      </span>
                    </span>
                  );
                  return orderNo ? (
                    <DropdownMenuItem key={item.id} asChild onSelect={markRead}>
                      <Link to="/admin/orders/$orderNo" params={{ orderNo }}>
                        {label}
                      </Link>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem key={item.id} onSelect={markRead}>
                      {label}
                    </DropdownMenuItem>
                  );
                })}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/admin/orders">{t("admin.viewAllOrders")}</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={app.toggleMode}
              aria-pressed={app.theme.mode === "dark"}
              aria-label={app.theme.mode === "dark" ? t("common.lightMode") : t("common.darkMode")}
              title={app.theme.mode === "dark" ? t("common.lightMode") : t("common.darkMode")}
              className="grid size-10 place-items-center rounded-xl border bg-surface hover:bg-muted"
            >
              {app.theme.mode === "dark" ? (
                <Sun className="size-5" aria-hidden />
              ) : (
                <Moon className="size-5" aria-hidden />
              )}
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={t("admin.userMenu")}
                className="grid size-10 place-items-center rounded-xl border bg-surface text-xs font-black hover:bg-muted"
              >
                FK
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-44">
                <DropdownMenuLabel>{t("demo.admin")}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/">{t("common.viewStore")}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    app.setRole("guest");
                    void navigate({ to: "/admin/login" });
                  }}
                >
                  <LogOut className="size-4" aria-hidden />
                  {t("common.signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <aside
            data-chrome
            className={cn(
              "sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 flex-col border-e bg-card transition-all md:flex",
              collapsed ? "w-[76px]" : "w-64",
            )}
          >
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
              <Sidebar collapsed={collapsed} />
            </div>
            <button
              type="button"
              onClick={() => setNavCollapsedByUser((v) => !v)}
              aria-label={collapsed ? t("admin.expand") : t("admin.collapse")}
              aria-expanded={!collapsed}
              title={collapsed ? t("admin.expand") : t("admin.collapse")}
              className={cn(
                "flex min-h-9 items-center justify-center gap-1 rounded-xl border text-xs font-bold text-muted-foreground hover:bg-muted",
                collapsed ? "mx-2 my-3" : "m-3",
              )}
            >
              <ChevronLeft
                className={cn("size-4 transition", collapsed ? "rotate-180" : "")}
                aria-hidden
              />
              {!collapsed && t("admin.collapse")}
            </button>
          </aside>

          <main
            className={cn(
              "w-full min-w-0 flex-1 px-2 py-3 sm:px-3",
              fill && "flex min-h-0 flex-col",
            )}
          >
            <div
              className={cn(
                "w-full",
                wide ? "max-w-none" : "mx-auto max-w-6xl",
                fill && "flex min-h-0 flex-1 flex-col",
              )}
            >
              <div className="mb-3 flex shrink-0 flex-wrap items-start justify-between gap-2">
                <div className="grid gap-1">
                  {breadcrumb}
                  <h1 className="text-2xl font-black tracking-tight">{title}</h1>
                  {description && (
                    <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
                  )}
                </div>
                {action}
              </div>
              <div className={cn(fill && "flex min-h-0 flex-1 flex-col")}>{children}</div>
            </div>
          </main>
        </div>

        <Sheet open={mobileNav} onOpenChange={setMobileNav}>
          <SheetContent
            side={app.isRtl ? "right" : "left"}
            className="w-[86%] max-w-xs overflow-y-auto p-0"
          >
            <SheetHeader className="flex-row items-center gap-2 p-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Store className="size-4" aria-hidden />
              </span>
              <SheetTitle className="truncate">{t("admin.area")}</SheetTitle>
            </SheetHeader>
            <Sidebar onNavigate={() => setMobileNav(false)} />
            <div className="grid gap-1 border-t p-3">
              <Link
                to="/"
                onClick={() => setMobileNav(false)}
                className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold hover:bg-muted"
              >
                <ExternalLink className="size-[18px]" aria-hidden />
                {t("common.viewStore")}
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </StoreTheme>
  );
}
