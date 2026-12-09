import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/lib/app-state";
import { BannerArt } from "@/components/store/ProductArt";
import { ImageField } from "@/components/admin/ImageField";
import { mediaUrl } from "@/lib/api";
import { AdminShell } from "@/components/admin/AdminShell";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/banners")({
  head: () => ({ meta: [{ title: "البانرات والأقسام | إدارة المتجر" }] }),
  component: BannersPage,
});

export function BannersContent() {
  const app = useApp();
  const { t } = app;
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState<string | undefined>(undefined);

  const submit = () => {
    if (!title.trim()) return;
    app.saveBanner({
      id: `b${Date.now()}`,
      titleKey: "banners.slideTitle",
      bodyKey: "banners.slideSubtitle",
      title: { ar: title, en: title },
      body: { ar: body, en: body },
      hue: (app.banners.length * 67 + 40) % 360,
      active: true,
      href: "/shop",
      image,
    });
    setTitle("");
    setBody("");
    setImage(undefined);
    toast.success(t("common.done"));
  };

  return (
    <div dir="ltr" className="flex flex-col gap-2 md:flex-row md:items-start">
      <aside className="order-1 w-full shrink-0 md:sticky md:top-20 md:w-[24rem] md:self-start">
          <div className="flex max-h-none flex-col overflow-hidden rounded-3xl border bg-card shadow-lift md:max-h-[calc(100vh-6.5rem)]">
            <header className="flex items-start gap-3 border-b bg-gradient-to-br from-primary/15 via-accent/50 to-card p-4">
              <div className="min-w-0">
                <p className="truncate text-base font-black">{t("banners.addSlide")}</p>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  {t("banners.slidesHint")}
                </p>
              </div>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 grid gap-2">
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t("banners.slideTitle")}
                className="h-10"
                aria-label={t("banners.slideTitle")}
              />
              <Input
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder={t("banners.slideSubtitle")}
                className="h-10"
                aria-label={t("banners.slideSubtitle")}
              />
              <ImageField value={image} onChange={setImage} label={t("banners.slideImage")} />
            </div>
            <footer className="grid gap-2 border-t bg-card/95 p-3">
              <Button
                onClick={submit}
                disabled={!title.trim()}
                className="h-11 w-full rounded-xl font-extrabold disabled:opacity-50"
              >
                <Plus className="size-4" aria-hidden />
                {t("common.add")}
              </Button>
            </footer>
          </div>
        </aside>

      <div dir={app.isRtl ? "rtl" : "ltr"} className="order-2 min-w-0 flex-1">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-black">{t("banners.slides")}</h2>
        </div>

        <ul className="grid gap-3">
          {app.banners.map((banner, index) => (
            <li key={banner.id} className="grid gap-2 rounded-2xl border p-2.5">
              <div className="flex items-start gap-2">
                <ImageField
                  value={banner.image}
                  onChange={(url) => app.saveBanner({ ...banner, image: url })}
                  fallback={<BannerArt hue={banner.hue} className="size-full" />}
                />
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <Input
                    value={banner.title?.[app.lang] ?? t(banner.titleKey)}
                    onChange={(event) =>
                      app.saveBanner({
                        ...banner,
                        title: { ar: event.target.value, en: event.target.value },
                      })
                    }
                    aria-label={t("banners.slideTitle")}
                    className="h-9 text-xs font-bold"
                  />
                  <Input
                    value={banner.body?.[app.lang] ?? t(banner.bodyKey)}
                    onChange={(event) =>
                      app.saveBanner({
                        ...banner,
                        body: { ar: event.target.value, en: event.target.value },
                      })
                    }
                    aria-label={t("banners.slideSubtitle")}
                    className="h-9 text-[11px]"
                  />
                </div>
                <div className="grid gap-1">
                  <button
                    type="button"
                    onClick={() => app.moveBanner(banner.id, -1)}
                    disabled={index === 0}
                    aria-label={t("common.previous")}
                    className="grid size-8 place-items-center rounded-lg border bg-surface hover:bg-muted disabled:opacity-30"
                  >
                    <ChevronUp className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => app.moveBanner(banner.id, 1)}
                    disabled={index === app.banners.length - 1}
                    aria-label={t("common.next")}
                    className="grid size-8 place-items-center rounded-lg border bg-surface hover:bg-muted disabled:opacity-30"
                  >
                    <ChevronDown className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => app.deleteBanner(banner.id)}
                    aria-label={t("common.delete")}
                    className="grid size-8 place-items-center rounded-lg border border-danger/30 text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="ms-auto flex items-center gap-1.5 font-bold">
                  {t("banners.active")}
                  <Switch
                    checked={banner.active}
                    onCheckedChange={() => app.toggleBanner(banner.id)}
                    aria-label={t("banners.active")}
                  />
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}


function BannersPage() {
  const app = useApp();
  const { t } = app;
  return (
    <AdminShell
      title={t("banners.title")}
      description={t("banners.body")}
      breadcrumb={
        <nav
          aria-label={t("admin.area")}
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <Link to="/admin" className="hover:text-foreground">
            {t("admin.navHome")}
          </Link>
          <span aria-hidden>›</span>
          <span className="font-bold text-foreground">{t("banners.title")}</span>
        </nav>
      }
      navCollapsed={false}
    >
      <BannersContent />
    </AdminShell>
  );
}
