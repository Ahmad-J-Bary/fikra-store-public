// @ts-nocheck
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  ChevronLeft,
  ExternalLink,
  Handshake,
  Home,
  LockKeyhole,
  LogOut,
  Menu,
  Moon,
  Package,
  Settings,
  ShoppingBag,
  Sun,
  Tags,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { StoreTheme } from "@/modules/storefront/theme/StoreTheme";
import { BrandMark } from "@/modules/storefront/components/Chrome";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/shared/ui/sheet";

export function AdminShell_adminPart1(props: Record<string, any>) {
  const { app, navigate, setMobileNav, t } = props;
  const isBrand = app.theme.palette === "brand";
  const darkMode = app.theme.mode === "dark";
  const headerClass = isBrand
    ? darkMode
      ? "sticky top-0 z-40 flex h-16 w-full shrink-0 items-center gap-2 border-b bg-[#F7F7F3] backdrop-blur-xl text-[#1E1E1C] px-3 sm:px-5"
      : "sticky top-0 z-40 flex h-16 w-full shrink-0 items-center gap-2 border-b bg-[#1E1E1C] backdrop-blur-xl text-white px-3 sm:px-5"
    : "sticky top-0 z-40 flex h-16 w-full shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur sm:px-5";
  const headerStyle = isBrand
    ? darkMode
      ? ({
          "--muted-foreground": "rgba(30,30,28,0.65)",
          "--foreground": "#1E1E1C",
          "--border": "rgba(0,0,0,0.12)",
          "--muted": "rgba(0,0,0,0.06)",
          "--surface": "rgba(255,255,255,0.9)",
          "--surface-muted": "rgba(0,0,0,0.05)",
          "--input": "rgba(0,0,0,0.08)",
          "--card": "rgba(255,255,255,0.9)",
        } as React.CSSProperties)
      : ({
          "--muted-foreground": "rgba(255,255,255,0.72)",
          "--foreground": "#FFFFFF",
          "--border": "rgba(255,255,255,0.12)",
          "--muted": "rgba(255,255,255,0.10)",
          "--surface": "rgba(255,255,255,0.08)",
          "--surface-muted": "rgba(255,255,255,0.12)",
          "--input": "rgba(255,255,255,0.15)",
          "--card": "rgba(255,255,255,0.08)",
        } as React.CSSProperties)
    : undefined;
  return (
    <>
{/* The header spans the full viewport width; the sidebar starts below it. */}
        <header
          data-chrome
          className={headerClass}
          style={headerStyle}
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
            <BrandMark className="size-10 shrink-0" header palette={app.theme.palette} mode={app.theme.mode} />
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
                  <span className="ltr-iso absolute -inset-e-1 -top-1 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[10px] font-black text-on-danger">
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
                        {item.title.ar}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {item.body.ar}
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
    </>
  );
}
