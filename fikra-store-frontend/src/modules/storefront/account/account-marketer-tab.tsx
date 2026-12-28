import { Loader2 } from "lucide-react";
import { AppLink } from "@/shared/navigation";
import { MarketerDashboard } from "@/modules/storefront/marketer/marketer-dashboard";
import { useApp } from "@/shared/lib/app-state";
import { programPrimaryLinkClass } from "@/modules/storefront/program-page";

export function AccountMarketerTab() {
  const app = useApp();
  const { t } = app;
  const me = app.marketerMe;

  if (!me) {
    return (
      <p className="flex items-center gap-2 rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {t("common.loading")}
      </p>
    );
  }

  if (me.status === "active") {
    return <MarketerDashboard me={me} />;
  }

  if (me.status === "pending") {
    return (
      <section className="grid gap-3 rounded-3xl border bg-card p-5 text-center">
        <Loader2 className="mx-auto size-8 text-muted-foreground" aria-hidden />
        <h2 className="text-lg font-black">{t("marketer.pendingTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("marketer.pendingBody")}</p>
      </section>
    );
  }

  return (
    <section className="grid gap-3 rounded-3xl border bg-card p-5 text-center">
      <h2 className="text-lg font-black">
        {me.status === "rejected" ? t("marketer.rejectedTitle") : t("marketer.suspendedTitle")}
      </h2>
      <p className="text-sm text-muted-foreground">
        {me.status === "rejected" ? t("marketer.rejectedBody") : t("marketer.suspendedBody")}
      </p>
      <AppLink href="/marketer" className={programPrimaryLinkClass}>
        {t("marketer.title")}
      </AppLink>
    </section>
  );
}