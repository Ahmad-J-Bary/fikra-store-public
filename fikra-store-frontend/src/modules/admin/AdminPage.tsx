import { useState, type ReactNode } from "react";
import { AdminShell } from "@/modules/admin/AdminShell";
import { AdminSearch, AdminToolbar } from "@/modules/admin/AdminToolbar";
import { cn } from "@/shared/lib/utils";

export type AdminPageSearch = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
};

/**
 * The one page template for the admin list screens.
 *
 * Layout, from top to bottom:
 * 1. The title only, with the page buttons (add, import, export) on the same row.
 *    Extra controls such as the orders period sit opposite the title.
 *    On a phone the search sits here as an icon next to those buttons.
 * 2. One row with the search field and the filters. No buttons here.
 *    On a phone the search field appears here after the icon is pressed.
 *    A custom orders range expands here the same way.
 * 3. The page body (table, list or cards), which fills the rest of the screen.
 *
 * Every admin list page uses this component so the header, the toolbar and the
 * body stay in the same order and look the same.
 */
export function AdminPage({
  title,
  actions,
  search,
  headerExtra,
  toolbar,
  headerTabs,
  children,
  wide = true,
  fill = true,
  navCollapsed,
  backHref,
}: {
  title: string;
  /** Buttons that belong to the page: add, import, export. */
  actions?: ReactNode;
  /** Search field. Desktop keeps it in the toolbar; a phone puts the icon by the title. */
  search?: AdminPageSearch;
  /** Extra controls opposite the title, such as the orders period filter. */
  headerExtra?: ReactNode;
  /** Filters, placed in one row under the title. */
  toolbar?: ReactNode;
  /** Tabs placed between the title row and the toolbar row. */
  headerTabs?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  fill?: boolean;
  navCollapsed?: boolean | undefined;
  backHref?: string;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const searchExpanded = Boolean(search && (searchOpen || search.value.length > 0));

  const closeSearch = () => {
    search?.onChange("");
    setSearchOpen(false);
  };

  const headerActions =
    search || actions || headerExtra ? (
      <div
        className={cn(
          "flex min-w-0 max-w-full items-center justify-end gap-2",
          headerExtra ? "max-lg:flex-1 flex-nowrap" : "flex-wrap",
        )}
      >
        {headerExtra ? (
          <div className="flex min-w-0 max-w-full max-lg:justify-end">{headerExtra}</div>
        ) : null}
        {search && !searchExpanded ? (
          <AdminSearch
            variant="icon"
            value={search.value}
            onChange={search.onChange}
            placeholder={search.placeholder}
            onOpen={() => setSearchOpen(true)}
            className="lg:hidden"
          />
        ) : null}
        {actions}
      </div>
    ) : undefined;

  const toolbarRow =
    search || toolbar ? (
      <>
        {search ? (
          <>
            <div className="hidden w-full min-w-0 lg:block lg:w-auto lg:flex-1">
              <AdminSearch
                value={search.value}
                onChange={search.onChange}
                placeholder={search.placeholder}
              />
            </div>
            {searchExpanded ? (
              <div className="w-full min-w-0 lg:hidden">
                <AdminSearch
                  value={search.value}
                  onChange={search.onChange}
                  placeholder={search.placeholder}
                  autoFocus={searchOpen}
                  onClose={closeSearch}
                />
              </div>
            ) : null}
          </>
        ) : null}
        {toolbar}
      </>
    ) : null;

  return (
    <AdminShell
      title={title}
      action={headerActions}
      wide={wide}
      fill={fill}
      navCollapsed={navCollapsed ?? false}
      nowrapTitle={Boolean(headerExtra)}
      {...(backHref ? { backHref } : {})}
    >
      {headerTabs ? <div className="mb-3">{headerTabs}</div> : null}
      {toolbarRow ? (
        <AdminToolbar className={cn("mb-3", !toolbar && !searchExpanded && "max-lg:hidden")}>
          {toolbarRow}
        </AdminToolbar>
      ) : null}
      {children}
    </AdminShell>
  );
}
