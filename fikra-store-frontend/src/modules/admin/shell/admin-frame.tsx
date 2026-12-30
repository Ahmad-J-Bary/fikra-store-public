import { AppLink } from "@/shared/navigation";
import { ChevronLeft } from "lucide-react";
import { useState, type ComponentType, type ReactNode } from "react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";

type AdminFrameProps = {
  Sidebar: ComponentType<{ collapsed?: boolean }>;
  title: string;
  description?: string | undefined;
  action?: ReactNode;
  breadcrumb?: ReactNode;
  children: ReactNode;
  wide?: boolean | undefined;
  /** Compress the sidebar to an icon rail while a side panel is open. */
  navCollapsed?: boolean | undefined;
  /** Keep the title and the opposite controls on one row, even on a phone. */
  nowrapTitle?: boolean | undefined;
  /** When set, shows a back control before the page title. */
  backHref?: string | undefined;
  fill?: boolean | undefined;
  listHeader?: ReactNode;
  headerTabs?: ReactNode;
};

export function AdminFrame({
  Sidebar,
  title,
  description,
  action,
  breadcrumb,
  children,
  wide,
  navCollapsed,
  nowrapTitle,
  backHref,
  fill,
  listHeader,
  headerTabs,
}: AdminFrameProps) {
  const { t } = useApp();
  const [collapsedByUser, setCollapsedByUser] = useState(false);
  const collapsed = collapsedByUser || Boolean(navCollapsed);

  return (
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
          onClick={() => setCollapsedByUser((v) => !v)}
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
          "w-full min-w-0 flex-1 px-2 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-1 sm:px-3 lg:pt-3 md:pb-3",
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
          {listHeader ? <div className="lg:hidden">{listHeader}</div> : null}
          {listHeader || title || action ? (
            <div
              className={cn(
                "mb-3 flex shrink-0 items-center justify-between gap-2",
                listHeader && "hidden lg:flex",
                nowrapTitle ? "flex-nowrap" : "flex-wrap",
              )}
            >
              <div className="min-w-0 flex-1">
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
                {description ? (
                  <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">{description}</p>
                ) : null}
              </div>
              {headerTabs || action ? (
                <div className="flex shrink-0 items-center gap-2">
                  {headerTabs}
                  {action}
                </div>
              ) : null}
            </div>
          ) : null}
          <div className={cn(fill && "flex min-h-0 flex-1 flex-col")}>{children}</div>
        </div>
      </main>
    </div>
  );
}
