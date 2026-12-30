import { AppLink, useAppLocation } from "@/shared/navigation";
import { Bell, ExternalLink, Moon, Settings, Sun } from "lucide-react";
import type { CSSProperties } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { BrandMark } from "@/shared/brand/BrandMark";
import { storefrontUrl } from "@/shared/lib/storefront-url";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export function AdminHeader() {
  const app = useApp();
  const { t } = app;
  const { pathname } = useAppLocation();
  const settingsActive = pathname === "/admin/settings" || pathname.startsWith("/admin/settings/");
  const isBrand = app.theme.palette === "brand" || app.theme.palette === "brand2";
  const headerClass = isBrand
    ? "sticky top-0 z-40 flex h-16 w-full shrink-0 items-center gap-2 border-b bg-[var(--brand-header-bg)] text-[var(--brand-header-fg)] px-3 sm:px-5"
    : "sticky top-0 z-40 flex h-16 w-full shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur-sm sm:px-5";
  const headerStyle = isBrand
    ? ({
        "--muted-foreground": "var(--brand-header-muted)",
        "--foreground": "var(--brand-header-fg)",
        "--border": "var(--brand-header-border)",
        "--muted": "var(--brand-header-soft)",
        "--surface": "var(--brand-header-surface)",
        "--surface-muted": "var(--brand-header-surface-muted)",
        "--input": "var(--brand-header-input)",
        "--card": "var(--brand-header-surface)",
      } as CSSProperties)
    : undefined;

  return (
    <>
      {/* The header spans the full viewport width; the sidebar starts below it. */}
      <header data-chrome className={headerClass} style={headerStyle}>
        <AppLink
          href="/admin"
          aria-label={t("admin.area")}
          className="flex min-w-0 items-center gap-2"
        >
          <BrandMark
            className="size-10 shrink-0"
            header
            palette={app.theme.palette}
            mode={app.theme.mode}
          />
          <span className="min-w-0">
            <span className="block truncate text-sm font-black leading-tight">{t("app.name")}</span>
            <span className="hidden truncate text-[10px] font-bold text-muted-foreground sm:block">
              {t("admin.area")}
            </span>
          </span>
        </AppLink>

        <span className="hidden h-5 w-px bg-border sm:block" aria-hidden />

        <div className="ms-auto flex items-center gap-1.5">
          <a
            href={storefrontUrl("/")}
            target="_blank"
            rel="noreferrer"
            aria-label={t("common.viewStore")}
            title={t("common.viewStore")}
            className="grid size-10 place-items-center rounded-xl border bg-surface hover:bg-muted sm:inline-flex sm:w-auto sm:gap-1.5 sm:px-3"
          >
            <ExternalLink className="size-4" aria-hidden />
            <span className="hidden text-xs font-bold sm:inline">{t("common.viewStore")}</span>
          </a>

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
                    <span className="text-[11px] text-muted-foreground">{item.body.ar}</span>
                  </span>
                );
                return orderNo ? (
                  <DropdownMenuItem key={item.id} asChild onSelect={markRead}>
                    <AppLink href={`/admin/orders/${orderNo}`}>{label}</AppLink>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem key={item.id} onSelect={markRead}>
                    {label}
                  </DropdownMenuItem>
                );
              })}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <AppLink href="/admin/orders">{t("admin.viewAllOrders")}</AppLink>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={app.toggleAdminMode}
            aria-pressed={app.adminMode === "dark"}
            aria-label={app.adminMode === "dark" ? t("common.lightMode") : t("common.darkMode")}
            title={app.adminMode === "dark" ? t("common.lightMode") : t("common.darkMode")}
            className="grid size-10 place-items-center rounded-xl border bg-surface hover:bg-muted"
          >
            {app.adminMode === "dark" ? (
              <Sun className="size-5" aria-hidden />
            ) : (
              <Moon className="size-5" aria-hidden />
            )}
          </button>

          <AppLink
            href="/admin/settings"
            aria-label={t("admin.navSettings")}
            title={t("admin.navSettings")}
            aria-current={settingsActive ? "page" : undefined}
            className={cn(
              "grid size-10 place-items-center rounded-xl border bg-surface hover:bg-muted",
              settingsActive && "border-primary bg-accent text-accent-foreground",
            )}
          >
            <Settings className="size-5" aria-hidden />
          </AppLink>
        </div>
      </header>
    </>
  );
}
