import { AppLink, useAppLocation } from "@/shared/navigation";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { adminNavItems, isAdminNavActive } from "./admin-nav";
import { useAdminNavBadges } from "./use-admin-nav-badges";
import { AdminMobileFabButton } from "./admin-mobile-fab";

/** Fixed mobile tab bar for the admin app. Mirrors the storefront bottom nav. */
export function AdminBottomNav() {
  const app = useApp();
  const { t } = app;
  const { pathname } = useAppLocation();
  const { newOrders, pendingJoin } = useAdminNavBadges();

  return (
    <nav
      data-chrome
      aria-label={t("admin.area")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/92 shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.25)] backdrop-blur-xl md:hidden"
    >
      <div className="relative mx-auto max-w-lg">
        <AdminMobileFabButton />
        <div className="grid h-[calc(3.75rem+env(safe-area-inset-bottom))] grid-cols-6 px-1 pb-[env(safe-area-inset-bottom)]">
          {adminNavItems.map((item) => {
            const label = t(item.labelKey);
            const active = isAdminNavActive(item, pathname);
            const count =
              item.badge === "orders" ? newOrders : item.badge === "join" ? pendingJoin : 0;
            const Icon = item.Icon;
            return (
              <AppLink
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={count > 0 ? `${label} (${count})` : label}
                className={cn(
                  "group relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] leading-none transition-colors duration-200",
                  active
                    ? "font-black text-foreground"
                    : "font-bold text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "relative grid h-8 w-10 place-items-center rounded-full transition-colors duration-200",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "group-hover:bg-muted group-active:bg-muted",
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                  {count > 0 ? (
                    <span className="ltr-iso absolute -top-1 inset-e-0 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-black text-on-danger ring-2 ring-background">
                      {count}
                    </span>
                  ) : null}
                </span>
                <span className="line-clamp-2 max-w-full text-center leading-[1.15]">{label}</span>
              </AppLink>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
