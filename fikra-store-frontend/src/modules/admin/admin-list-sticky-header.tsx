import type { ReactNode } from "react";
import { AppLink } from "@/shared/navigation";
import { ChevronLeft } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { AdminFiltersClear, AdminFiltersToggle, AdminSearch } from "@/modules/admin/AdminToolbar";
import { FilterBar } from "@/shared/ui/filter-select";

type PageSearch = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
};

/** Mobile-only: storefront-style title row + collapsible filters. */
export function AdminListStickyHeader({
  title,
  backHref,
  headerTabs,
  headerExtra,
  toolbar,
  search,
  actions,
  activeFilterCount,
  onClearFilters,
  filterControlsId,
  filtersOpen,
  onFiltersOpen,
  searchExpanded,
  searchOpen,
  onSearchOpen,
  onCloseSearch,
  showFilterToggle,
}: {
  title: string;
  backHref?: string | undefined;
  headerTabs?: ReactNode;
  headerExtra?: ReactNode;
  toolbar?: ReactNode;
  search?: PageSearch | undefined;
  actions?: ReactNode;
  activeFilterCount: number;
  onClearFilters?: (() => void) | undefined;
  filterControlsId: string;
  filtersOpen: boolean;
  onFiltersOpen: (open: boolean) => void;
  searchExpanded: boolean;
  searchOpen: boolean;
  onSearchOpen: () => void;
  onCloseSearch: () => void;
  showFilterToggle: boolean;
}) {
  const { t } = useApp();
  const panelOpen = filtersOpen || searchExpanded;

  return (
    <div
      className={cn(
        "fikra-sticky-filters sticky top-16 z-20 -mx-2 shrink-0 bg-background/95 px-2 pt-1 backdrop-blur-sm sm:-mx-3 sm:px-3 md:top-18.5",
        panelOpen && "border-b border-border/80 pb-2",
      )}
    >
      {headerTabs ? <div className="mb-1">{headerTabs}</div> : null}

      <div className="flex w-full min-w-0 items-center justify-between gap-1">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
          {backHref ? (
            <AppLink
              href={backHref}
              aria-label={t("common.back")}
              className="grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-6 rtl:rotate-180" aria-hidden />
            </AppLink>
          ) : null}
          <h1 className="min-w-0 flex-1 truncate text-2xl font-black tracking-tight">{title}</h1>
        </div>
        <div
          dir="ltr"
          className="flex shrink-0 flex-nowrap items-center justify-end gap-1"
        >
          {actions}
          {search && !searchExpanded ? (
            <AdminSearch
              variant="icon"
              value={search.value}
              onChange={search.onChange}
              placeholder={search.placeholder}
              onOpen={onSearchOpen}
            />
          ) : null}
          {showFilterToggle ? (
            <AdminFiltersToggle
              open={filtersOpen}
              onToggle={() => onFiltersOpen(!filtersOpen)}
              activeCount={activeFilterCount}
              controlsId={filterControlsId}
            />
          ) : null}
          {activeFilterCount > 0 && onClearFilters ? (
            <AdminFiltersClear onClear={onClearFilters} />
          ) : null}
        </div>
      </div>

      <div
        className={cn(panelOpen ? "block" : "hidden")}
        onFocusCapture={() => onFiltersOpen(true)}
        onPointerDownCapture={() => onFiltersOpen(true)}
      >
        {searchExpanded && search ? (
          <div className="mt-2 w-full min-w-0">
            <AdminSearch
              value={search.value}
              onChange={search.onChange}
              placeholder={search.placeholder}
              autoFocus={searchOpen}
              onClose={onCloseSearch}
            />
          </div>
        ) : null}
        {(toolbar || headerExtra) && (
          <FilterBar
            id={filterControlsId}
            role="group"
            aria-label={t("shop.filtersTitle")}
            className="mt-2"
          >
            {headerExtra}
            {toolbar}
          </FilterBar>
        )}
      </div>
    </div>
  );
}