import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { StoreMap } from "@/components/store/StoreMap";
import { useApp } from "@/lib/app-state";
import { waLink } from "@/lib/format";
import { STORE } from "@/lib/store-config";

export const Route = createFileRoute("/_store/contact")({
  head: () => ({
    meta: [
      { title: "تواصل معنا | متجر فكرة" },
      { name: "description", content: "واتساب، هاتف، عنوان وأوقات العمل — متجر فكرة." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const app = useApp();
  const { t } = app;
  return (
    <div className="mx-auto max-w-4xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("content.contactTitle")}</span>
      </nav>

      <h1 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">
        {t("content.contactTitle")}
      </h1>
      <p className="mt-1 max-w-xl text-sm text-muted-foreground">{t("content.contactBody")}</p>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <a
            href={waLink(t("store.whatsapp"))}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-13 items-center gap-3 rounded-2xl bg-success px-4 text-on-success"
          >
            <MessageCircle className="size-5 shrink-0" aria-hidden />
            <span className="font-extrabold">{t("store.whatsapp")}</span>
          </a>
          <a
            href={`tel:${app.settings.phone.replace(/\s/g, "")}`}
            className="flex min-h-12 items-center gap-3 rounded-2xl border bg-card px-4 hover:bg-muted"
          >
            <Phone className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="ltr-iso text-sm font-bold">{app.settings.phone}</span>
          </a>
          <a
            href={STORE.location.mapUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-3 rounded-2xl border bg-card px-4 py-3 hover:bg-muted"
          >
            <MapPin className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <p className="text-sm font-bold">{t("content.address")}</p>
              <p className="text-xs text-muted-foreground">{app.settings.address}</p>
            </div>
          </a>
          <div className="flex items-start gap-3 rounded-2xl border bg-card px-4 py-3">
            <Clock className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <p className="text-sm font-bold">{t("store.hours")}</p>
              <p className="text-xs text-muted-foreground">{app.settings.hours}</p>
              {app.settings.hoursNote && (
                <p className="mt-1 text-xs text-muted-foreground">{app.settings.hoursNote}</p>
              )}
            </div>
          </div>
        </div>

        <StoreMap provider={app.settings.mapProvider} className="h-72 md:h-auto md:min-h-80" />
      </div>

      <p className="mt-4 rounded-2xl bg-surface-muted p-3 text-xs text-muted-foreground">
        {t("store.footerNote")}
      </p>
    </div>
  );
}
