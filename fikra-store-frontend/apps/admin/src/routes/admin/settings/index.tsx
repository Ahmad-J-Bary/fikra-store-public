import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, LogOut } from "lucide-react";
import { useState } from "react";
import { AdminPage } from "@/modules/admin/AdminPage";
import { tabs } from "@/modules/admin/settings-shared";
import { useApp } from "@/shared/lib/app-state";
import { useAppNavigate } from "@/shared/navigation";
import { ConfirmDialog } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";

export const Route = createFileRoute("/admin/settings/")({
  head: () => ({ meta: [{ title: "الإعدادات | إدارة المتجر" }] }),
  component: SettingsIndexPage,
});

function SettingsIndexPage() {
  const app = useApp();
  const { t } = app;
  const navigate = useAppNavigate();
  const [signOutOpen, setSignOutOpen] = useState(false);

  return (
    <AdminPage title={t("settings.title")} fill={false}>
      <nav aria-label={t("settings.title")} className="grid gap-2">
        {tabs.map((item) => (
          <Link
            key={item.key}
            to="/admin/settings/$section"
            params={{ section: item.key }}
            className="flex min-h-12 items-center gap-2 rounded-2xl border bg-card px-4 text-sm font-bold transition hover:bg-muted"
          >
            {t(item.label)}
            <ChevronLeft
              className="ms-auto size-4 text-muted-foreground rtl:rotate-180"
              aria-hidden
            />
          </Link>
        ))}
      </nav>

      <Separator className="my-5" />

      <Button
        variant="destructive"
        className="h-12 w-full rounded-2xl text-sm font-extrabold"
        onClick={() => setSignOutOpen(true)}
      >
        <LogOut className="size-4" aria-hidden />
        {t("common.signOut")}
      </Button>

      <ConfirmDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        title={t("settings.signOutTitle")}
        body={t("account.signOutBody")}
        confirmLabel={t("common.signOut")}
        destructive
        onConfirm={() => {
          app.signOut();
          navigate("/admin/login");
        }}
      />
    </AdminPage>
  );
}
