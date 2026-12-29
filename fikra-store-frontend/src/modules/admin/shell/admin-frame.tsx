// @ts-nocheck
import { AppLink, useAppNavigate, useAppLocation } from "@/shared/navigation";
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
import { StoreTheme } from "@/shared/brand/StoreTheme";
import { BrandMark } from "@/shared/brand/BrandMark";
import { storefrontUrl } from "@/shared/lib/storefront-url";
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

export function AdminFrame(props: Record<string, any>) {
  const {
    Sidebar,
    action,
    app,
    breadcrumb,
    children,
    collapsed,
    description,
    fill,
    mobileNav,
    nowrapTitle,
    setMobileNav,
    setNavCollapsedByUser,
    t,
    title,
    wide,
    backHref,
  } = props;
  return (
    <>
<div className="flex min-h-0 flex-1">
          <aside
            data-chrome
            className={cn(
              "sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 flex-col border-e bg-card transition-all md:flex",
              collapsed ? "w-19" : "w-64",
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
              <div
                className={cn(
                  "mb-3 flex shrink-0 items-center justify-between gap-2",
                  nowrapTitle ? "flex-nowrap" : "flex-wrap",
                )}
              >
                <div className={cn("grid min-w-0 gap-1", nowrapTitle && "shrink-0")}>
                  {breadcrumb}
                  <div className="flex min-w-0 items-center gap-1">
                    {backHref ? (
                      <AppLink
                        href={backHref}
                        aria-label={t("common.back")}
                        className="grid size-10 shrink-0 place-items-center rounded-xl text-2xl font-black leading-none text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      >
                        <ChevronLeft className="size-6 rtl:rotate-180" aria-hidden />
                      </AppLink>
                    ) : null}
                    <h1 className="min-w-0 truncate text-2xl font-black tracking-tight">{title}</h1>
                  </div>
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
              <BrandMark className="size-9 shrink-0" />
              <SheetTitle className="truncate">{t("admin.area")}</SheetTitle>
            </SheetHeader>
            <Sidebar onNavigate={() => setMobileNav(false)} />
            <div className="grid gap-1 border-t p-3">
              <a
                href={storefrontUrl("/")}
                onClick={() => setMobileNav(false)}
                className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold hover:bg-muted"
              >
                <ExternalLink className="size-4.5" aria-hidden />
                {t("common.viewStore")}
              </a>
            </div>
          </SheetContent>
        </Sheet>
    </>
  );
}
