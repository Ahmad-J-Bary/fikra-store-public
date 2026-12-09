import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/lib/app-state";
import { AdminShell } from "@/components/admin/AdminShell";
import { EmptyState } from "@/components/kit";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/admin/activity")({
  head: () => ({ meta: [{ title: "سجل النشاط | إدارة المتجر" }] }),
  component: ActivityPage,
});

const kinds = ["all", "price", "order", "invoice", "settings", "security", "product"] as const;

function ActivityPage() {
  const app = useApp();
  const { t } = app;
  const [kind, setKind] = useState<(typeof kinds)[number]>("all");

  const entries = app.activity.filter((entry) => (kind === "all" ? true : entry.kind === kind));

  return (
    <AdminShell
      title={t("activity.title")}
      description={t("activity.body")}
      wide
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <span aria-hidden>›</span>
          <span className="font-bold text-foreground">{t("activity.title")}</span>
        </nav>
      }
      action={
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-surface-muted px-3 py-1.5 text-[11px] font-bold text-muted-foreground">
            {t("activity.readOnly")}
          </span>
          <Select value={kind} onValueChange={(value) => setKind(value as (typeof kinds)[number])}>
            <SelectTrigger className="h-10 w-40" aria-label={t("activity.action")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {kinds.map((item) => (
                <SelectItem key={item} value={item}>
                  {item === "all" ? t("activity.allActions") : item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      }
    >
      {entries.length === 0 ? (
        <EmptyState
          icon={<Activity className="size-6" />}
          title={t("activity.empty")}
          body={t("activity.emptyBody")}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border bg-card md:block">
            <table className="admin-table w-full min-w-[640px] text-sm">
              <thead className="bg-surface-muted text-xs text-muted-foreground">
                <tr>
                  {[
                    t("activity.time"),
                    t("activity.actor"),
                    t("activity.action"),
                    t("activity.target"),
                  ].map((label) => (
                    <th key={label} className="px-3 py-2.5 text-start font-bold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-t">
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {app.date(entry.at, true)}
                    </td>
                    <td className="px-3 py-2.5 font-bold">
                      {entry.actor === "You" ? t("activity.you") : entry.actor}
                    </td>
                    <td className="px-3 py-2.5">{entry.action[app.lang]}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{entry.target[app.lang]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid gap-2 md:hidden">
            {entries.map((entry) => (
              <li key={entry.id} className="grid gap-1 rounded-2xl border bg-card p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold">{entry.action[app.lang]}</span>
                  <span className="text-[10px] text-muted-foreground">{app.date(entry.at)}</span>
                </div>
                <span className="text-xs text-muted-foreground">{entry.target[app.lang]}</span>
                <span className="text-[10px] text-muted-foreground">
                  {entry.actor === "You" ? t("activity.you") : entry.actor}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminShell>
  );
}
