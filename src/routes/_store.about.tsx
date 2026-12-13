import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import { useApp } from "@/lib/app-state";
import { STORE } from "@/lib/store-config";
import { BannerArt } from "@/components/store/ProductArt";

export const Route = createFileRoute("/_store/about")({
  head: () => ({
    meta: [
      { title: "عن المتجر | متجر فكرة" },
      { name: "description", content: "من نحن، وكيف تصل المنتجات إليك في متجر فكرة." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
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
        <span className="font-bold text-foreground">{t("content.aboutTitle")}</span>
      </nav>

      <h1 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">
        {t("content.aboutTitle")}
      </h1>

      <section className="mt-4 overflow-hidden rounded-[2rem] border bg-card">
        <BannerArt hue={150} className="h-40 w-full md:h-56" />
        <div className="grid gap-3 p-5 md:p-7">
          <p className="text-sm text-muted-foreground">{t("content.aboutBody1")}</p>
          <p className="text-sm text-muted-foreground">{t("content.aboutBody2")}</p>
        </div>
      </section>

      <section className="mt-4 rounded-3xl border bg-card p-5">
        <h2 className="flex items-center gap-2 font-black">
          <ShieldCheck className="size-5 text-success" aria-hidden />
          {t("content.aboutValues")}
        </h2>
        <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
          {[t("content.value1"), t("content.value2"), t("content.value3")].map((value) => (
            <li key={value} className="flex items-start gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              {value}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-4 grid gap-3 rounded-3xl bg-ink p-5 text-ink-foreground sm:grid-cols-3">
        <div>
          <p className="text-xs font-bold opacity-70">{t("content.contactTitle")}</p>
          <p className="ltr-iso mt-1 font-extrabold">{app.settings.phone}</p>
        </div>
        <div>
          <p className="text-xs font-bold opacity-70">{t("content.address")}</p>
          <a
            href={STORE.location.mapUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 block font-extrabold underline decoration-current/30 underline-offset-4 hover:decoration-current"
          >
            {app.settings.address}
          </a>
        </div>
        <div>
          <p className="text-xs font-bold opacity-70">{t("store.hours")}</p>
          <p className="mt-1 font-extrabold">{app.settings.hours}</p>
        </div>
      </section>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        {app.settings.storeName} — <span className="ltr-iso">FIKRA STORE</span>
      </p>
    </div>
  );
}
