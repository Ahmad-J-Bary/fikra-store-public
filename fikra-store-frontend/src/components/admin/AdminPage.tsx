import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminToolbar } from "@/components/admin/AdminToolbar";

/**
 * The one page template for the admin list screens.
 *
 * Layout, from top to bottom:
 * 1. The title only, with the page buttons (add, import, export) on the same row.
 * 2. One row with the search field and the filters. No buttons here.
 * 3. The page body (table, list or cards), which fills the rest of the screen.
 *
 * Every admin list page uses this component so the header, the toolbar and the
 * body stay in the same order and look the same.
 */
export function AdminPage({
  title,
  actions,
  toolbar,
  children,
  wide = true,
  fill = true,
  navCollapsed,
}: {
  title: string;
  /** Buttons that belong to the page: add, import, export. */
  actions?: ReactNode;
  /** Search field and filters, placed in one row under the title. */
  toolbar?: ReactNode;
  children: ReactNode;
  wide?: boolean;
  fill?: boolean;
  navCollapsed?: boolean | undefined;
}) {
  return (
    <AdminShell
      title={title}
      action={actions}
      wide={wide}
      fill={fill}
      navCollapsed={navCollapsed ?? false}
    >
      {toolbar ? <AdminToolbar className="mb-3">{toolbar}</AdminToolbar> : null}
      {children}
    </AdminShell>
  );
}
