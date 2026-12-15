import { createFileRoute } from "@tanstack/react-router";
import { Activity } from "lucide-react";
import { useState } from "react";
import { useAdminPref } from "@/lib/admin-prefs";
import { useApp } from "@/lib/app-state";
import { api } from "@/lib/api";
import { useLive } from "@/lib/use-live";
import { AdminPage } from "@/components/admin/AdminPage";
import { AdminSearch } from "@/components/admin/AdminToolbar";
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

const kinds = [
  { value: "all", key: "activity.allActions" },
  { value: "price", key: "activity.kindPrice" },
  { value: "order", key: "activity.kindOrder" },
  { value: "invoice", key: "activity.kindInvoice" },
  { value: "settings", key: "activity.kindSettings" },
  { value: "security", key: "activity.kindSecurity" },
  { value: "product", key: "activity.kindProduct" },
] as const;

type Kind = (typeof kinds)[number]["value"];

function ActivityPage() {
  const app = useApp();
  const { t } = app;
  const [kind, setKind] = useAdminPref<Kind>("activity.kind", "all");
  const [q, setQ] = useState("");
  // The log lives in the database. This part of the page refreshes on its own.
  const live = useLive(() => api.activity(), 10_000, { enabled: app.role === "admin" });
  const source = live.data ?? app.activity;

  const entries = source
    .filter((entry) => (kind === "all" ? true : entry.kind === kind))
    .filter((entry) => {
      if (!q.trim()) return true;
      const needle = q.trim().toLowerCase();
      return (
        entry.action[app.lang].toLowerCase().includes(needle) ||
        entry.target[app.lang].toLowerCase().includes(needle)
      );
    });

  return (
    <AdminPage
      title={t("activity.title")}
      toolbar={
        <>
          <AdminSearch value={q} onChange={setQ} placeholder={t("activity.search")} />
          <Select
            value={kind === "all" ? "" : kind}
            onValueChange={(value) => setKind(value as Kind)}
          >
            <SelectTrigger
              className="h-11 w-full min-w-0 rounded-xl border bg-surface sm:w-48"
              aria-label={t("activity.filterLabel")}
            >
              <SelectValue placeholder={t("activity.filterLabel")} />
            </SelectTrigger>
            <SelectContent>
              {kinds.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {t(item.key)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      }
    >
      {entries.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            icon={<Activity className="size-6" />}
            title={t("activity.empty")}
            body={t("activity.emptyBody")}
          />
        </div>
      ) : (
        <>
          <div className="mt-3 hidden min-h-0 flex-1 overflow-auto rounded-2xl border bg-card md:block">
            <table className="admin-table sticky-head w-full min-w-[640px] text-sm">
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

          <ul className="mt-3 grid min-h-0 flex-1 content-start gap-2 overflow-y-auto md:hidden">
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
    </AdminPage>
  );
}
