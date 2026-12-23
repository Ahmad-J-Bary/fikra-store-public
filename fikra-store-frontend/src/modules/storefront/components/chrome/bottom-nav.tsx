import { AppLink, useAppLocation } from "@/shared/navigation";
import { BadgePercent, Grid2x2, Heart, House, Package, User } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { useActiveNav } from "./use-active-nav";

export function BottomNav() {
  const app = useApp();
  const { t } = app;
  const location = useAppLocation();
  const pathname = location.pathname;
  const active = useActiveNav();
  const items = [
    { to: "/" as const, label: t("store.tabHome"), Icon: House, active: active.home },
    {
      to: "/shop" as const,
      label: t("store.products"),
      Icon: Package,
      active: active.shopAll,
      exactSearch: true,
    },
    {
      to: "/categories" as const,
      label: t("store.categories"),
      Icon: Grid2x2,
      active: active.categories,
    },
    {
      to: "/favorites" as const,
      label: t("store.favorites"),
      Icon: Heart,
      active: pathname === "/favorites",
      count: app.favorites.length,
    },
    {
      to: "/shop" as const,
      search: { offers: true as const },
      label: t("store.offers"),
      Icon: BadgePercent,
      active: active.offers,
      exactSearch: true,
    },
    {
      to: (!app.hydrated || (app.role === "customer" && app.customer) ? "/account" : "/login") as
        "/account" | "/login",
      search:
        !app.hydrated || (app.role === "customer" && app.customer)
          ? { tab: "profile" as const }
          : undefined,
      label: t("store.account"),
      Icon: User,
      active: pathname === "/account" || pathname.startsWith("/account/") || pathname === "/login",
    },
  ];

  return (
    <nav
      data-chrome
      data-bottom-nav
      aria-label={t("store.bottomNav")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/92 shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.25)] backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto grid h-[3.75rem] max-w-lg grid-cols-6 px-1 pb-[env(safe-area-inset-bottom)]">
        {items.map(({ to, search, label, Icon, active: isActive, count, exactSearch }) => (
          <AppLink
            key={`${to}-${label}`}
            href={
              search
                ? `${to}?${new URLSearchParams(
                    Object.entries(search).map(([key, value]) => [key, String(value)]),
                  ).toString()}`
                : to
            }
            {...(exactSearch ? { activeOptions: { exact: true, includeSearch: true } } : {})}
            aria-current={isActive ? "page" : undefined}
            aria-label={count ? `${label} (${count})` : label}
            className={cn(
              "group relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] leading-none transition-colors duration-200",
              isActive
                ? "font-black text-foreground"
                : "font-bold text-muted-foreground hover:text-foreground",
            )}
          >
            <span
              className={cn(
                "relative grid h-8 w-10 place-items-center rounded-full transition-colors duration-200",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "group-hover:bg-muted group-active:bg-muted",
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
              {count ? (
                <span className="ltr-iso absolute -top-1 inset-e-0 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-black text-on-danger ring-2 ring-background">
                  {count}
                </span>
              ) : null}
            </span>
            <span className="max-w-full truncate">{label}</span>
          </AppLink>
        ))}
      </div>
    </nav>
  );
}
