import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  ChevronLeft,
  ExternalLink,
  Home,
  Image,
  LayoutGrid,
  LockKeyhole,
  LogOut,
  Menu,
  Moon,
  Package,
  Palette,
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

const nav = [
  { to: "/admin", labelKey: "admin.navHome", Icon: Home, exact: true },
  { to: "/admin/orders", labelKey: "admin.navOrders", Icon: ShoppingBag, badge: true },
  { to: "/admin/products", labelKey: "admin.navProducts", Icon: Package },
  { to: "/admin/categories", labelKey: "admin.navCategories", Icon: Tags },
  { to: "/admin/customers", labelKey: "admin.navCustomers", Icon: Users },
  { to: "/admin/settings", labelKey: "admin.navSettings", Icon: Settings },
  { to: "/admin/security", labelKey: "admin.navSecurity", Icon: LockKeyhole },
  { to: "/admin/activity", labelKey: "admin.navActivity", Icon: Activity },
] as const;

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

  return (
    <nav
      aria-label={app.t("admin.area")}
      className={cn("grid content-start gap-1", collapsed ? "px-2 py-3" : "p-3")}
    >
      {nav.map(({ to, labelKey, Icon, ...rest }) => {
        const active = "exact" in rest && rest.exact ? pathname === to : pathname.startsWith(to);
        const label = app.t(labelKey);
        return (
          <Link
            key={to}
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
            {!collapsed && "badge" in rest && rest.badge && newOrders > 0 && (
              <span className="ltr-iso ms-auto grid min-w-6 place-items-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-black text-primary-foreground">
                {newOrders}
              </span>
            )}
            {collapsed && "badge" in rest && rest.badge && newOrders > 0 && (
              <span
                className="ltr-iso absolute end-1.5 top-1.5 size-2 rounded-full bg-primary"
                aria-hidden
              />
            )}
          </Link>
        );
      })}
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
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  breadcrumb?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  /** Compress the navigation to an icon rail, e.g. while a side panel is open. */
  navCollapsed?: boolean;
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
      <div data-surface="admin" className="min-h-screen bg-background text-foreground">
        <div className="flex min-h-screen">
          <aside
            data-chrome
            className={cn(
              "sticky top-0 hidden h-screen shrink-0 flex-col border-e bg-card transition-all md:flex",
              collapsed ? "w-[76px]" : "w-64",
            )}
          >
            <div
              className={cn(
                "flex items-center gap-2 border-b p-3",
                collapsed && "justify-center px-2",
              )}
            >
              <Link
                to="/admin"
                aria-label={t("app.name")}
                className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-card"
              >
                <Store className="size-5" aria-hidden />
              </Link>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="truncate text-sm font-black">{t("app.name")}</p>
                  <p className="truncate text-[10px] font-bold text-muted-foreground">
                    {t("admin.area")}
                  </p>
                </div>
              )}
            </div>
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

          <div className="flex min-w-0 flex-1 flex-col">
            <header
              data-chrome
              className="sticky top-0 z-30 flex items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur sm:px-5"
            >
              <button
                type="button"
                onClick={() => setMobileNav(true)}
                aria-label={t("store.menu")}
                className="grid size-10 place-items-center rounded-xl border bg-surface md:hidden"
              >
                <Menu className="size-5" aria-hidden />
              </button>
              <Link to="/admin" className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-black">{t("app.name")}</span>
                <span className="hidden rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground sm:inline">
                  {t("admin.area")}
                </span>
              </Link>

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
                    aria-label={`${t("admin.notifications")} (${newOrders.length})`}
                    className="relative grid size-10 place-items-center rounded-xl border bg-surface hover:bg-muted"
                  >
                    <Bell className="size-5" aria-hidden />
                    {newOrders.length > 0 && (
                      <span className="ltr-iso absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[10px] font-black text-on-danger">
                        {newOrders.length}
                      </span>
                    )}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-64">
                    <DropdownMenuLabel>{t("admin.newOrders")}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {newOrders.length === 0 && (
                      <p className="px-2 py-3 text-xs text-muted-foreground">
                        {t("admin.noNewOrders")}
                      </p>
                    )}
                    {newOrders.slice(0, 5).map((order) => (
                      <DropdownMenuItem key={order.no} asChild>
                        <Link to="/admin/orders/$orderNo" params={{ orderNo: order.no }}>
                          <span className="ltr-iso font-bold">{order.no}</span>
                          <span className="ms-auto text-xs text-muted-foreground">
                            {order.customerName}
                          </span>
                        </Link>
                      </DropdownMenuItem>
                    ))}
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
                  aria-label={
                    app.theme.mode === "dark" ? t("common.lightMode") : t("common.darkMode")
                  }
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

            <main
              className={cn(
                "w-full flex-1 px-2 py-3 sm:px-3",
                wide ? "max-w-none" : "mx-auto max-w-6xl",
              )}
            >
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div className="grid gap-1">
                  {breadcrumb}
                  <h1 className="text-2xl font-black tracking-tight">{title}</h1>
                  {description && (
                    <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
                  )}
                </div>
                {action}
              </div>
              {children}
            </main>
          </div>
        </div>

        <Sheet open={mobileNav} onOpenChange={setMobileNav}>
          <SheetContent
            side={app.isRtl ? "right" : "left"}
            className="w-[86%] max-w-xs overflow-y-auto p-0"
          >
            <SheetHeader className="p-3">
              <SheetTitle>{t("admin.area")}</SheetTitle>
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
