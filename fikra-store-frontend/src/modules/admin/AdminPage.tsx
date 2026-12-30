import { useId, useState, type ReactNode } from "react";
import { AdminShell } from "@/modules/admin/AdminShell";
import { AdminSearch, AdminToolbar } from "@/modules/admin/AdminToolbar";
import { AdminListStickyHeader } from "@/modules/admin/admin-list-sticky-header";
import { cn } from "@/shared/lib/utils";

export type AdminPageSearch = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
};

export function AdminPage({
  title,
  actions,
  search,
  headerExtra,
  toolbar,
  headerTabs,
  activeFilterCount = 0,
  onClearFilters,
  children,
  wide = true,
  fill = true,
  navCollapsed,
  backHref,
}: {
  title: string;
  actions?: ReactNode;
  search?: AdminPageSearch;
  headerExtra?: ReactNode;
  toolbar?: ReactNode;
  headerTabs?: ReactNode;
  activeFilterCount?: number;
  onClearFilters?: () => void;
  children: ReactNode;
  wide?: boolean;
  fill?: boolean;
  navCollapsed?: boolean | undefined;
  backHref?: string;
}) {
  const filterControlsId = useId();
  const [searchOpen, setSearchOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchExpanded = Boolean(search && (searchOpen || search.value.length > 0));
  const listFilters = Boolean(toolbar || search || headerExtra);

  const closeSearch = () => {
    search?.onChange("");
    setSearchOpen(false);
  };

  const desktopActions =
    listFilters && (headerExtra || actions) ? (
      <div className="flex shrink-0 items-center justify-end gap-2">
        {headerExtra}
        {actions}
      </div>
    ) : (
      actions
    );

  const mobileHeader = listFilters ? (
    <AdminListStickyHeader
      title={title}
      {...(backHref ? { backHref } : {})}
      {...(headerTabs ? { headerTabs } : {})}
      {...(headerExtra ? { headerExtra } : {})}
      {...(toolbar ? { toolbar } : {})}
      {...(search ? { search } : {})}
      {...(actions ? { actions } : {})}
      activeFilterCount={activeFilterCount}
      {...(onClearFilters ? { onClearFilters } : {})}
      filterControlsId={filterControlsId}
      filtersOpen={filtersOpen}
      onFiltersOpen={setFiltersOpen}
      searchExpanded={searchExpanded}
      searchOpen={searchOpen}
      onSearchOpen={() => setSearchOpen(true)}
      onCloseSearch={closeSearch}
      showFilterToggle={Boolean(toolbar)}
    />
  ) : undefined;

  const desktopToolbar =
    listFilters && (search || toolbar) ? (
      <AdminToolbar className="mb-3 hidden lg:flex">
        {search ? (
          <div className="w-full min-w-0 lg:w-auto lg:flex-1">
            <AdminSearch
              value={search.value}
              onChange={search.onChange}
              placeholder={search.placeholder}
            />
          </div>
        ) : null}
        {toolbar}
      </AdminToolbar>
    ) : null;

  return (
    <AdminShell
      title={title}
      action={listFilters ? desktopActions : actions}
      listHeader={mobileHeader}
      wide={wide}
      fill={fill}
      navCollapsed={navCollapsed ?? false}
      nowrapTitle={Boolean(headerExtra)}
      {...(backHref ? { backHref } : {})}
    >
      {headerTabs && listFilters ? (
        <div className="mb-3 hidden lg:block">{headerTabs}</div>
      ) : null}
      {desktopToolbar}
      <div className={cn(fill && "flex min-h-0 flex-1 flex-col")}>{children}</div>
    </AdminShell>
  );
}