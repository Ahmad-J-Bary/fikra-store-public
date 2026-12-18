import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";

export const Route = createFileRoute("/_store/privacy")({
  head: () => ({ meta: [{ title: "سياسة الخصوصية | متجر فكرة" }] }),
  component: PrivacyPage,
});

const sections = [
  { id: "what", ar: "ما نجمعه" },
  { id: "why", ar: "لماذا نجمعه" },
  { id: "storage", ar: "مكان التخزين" },
  { id: "sharing", ar: "المشاركة مع أطراف أخرى" },
  { id: "rights", ar: "حقوقك" },
];

const body: Record<string, { ar: string;}> = {
  what: {
    ar: "نجمع اسمك ورقم هاتفك وعنوان التوصيل وملاحظات الطلب فقط.",
  },
  why: {
    ar: "نحتاجها للتأكد من الطلب وترتيب التوصيل والتواصل معك بشأنه.",
  },
  storage: {
    ar: "في هذا النموذج التجريبي تُحفظ بياناتك في متصفح جهازك فقط.",
  },
  sharing: {
    ar: "لا نبيع بياناتك ولا نشاركها مع أي طرف آخر.",
  },
  rights: {
    ar: "يمكنك طلب حذف بياناتك بالتواصل معنا على واتساب في أي وقت.",
  },
};

function PrivacyPage() {
  const app = useApp();
  const { t } = app;
  return (
    <div className="mx-auto max-w-5xl px-4 pt-5">
      <nav
        aria-label={t("content.home")}
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/" className="hover:text-foreground">
          {t("content.home")}
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span className="font-bold text-foreground">{t("content.privacyTitle")}</span>
      </nav>

      <h1 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">
        {t("content.privacyTitle")}
      </h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{app.settings.privacy}</p>

      <div className="mt-4 grid gap-5 md:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label={t("content.toc")} className="hidden md:block">
          <ol className="sticky top-24 grid gap-1 rounded-2xl border bg-card p-3 text-sm">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="block rounded-lg px-2 py-1.5 font-bold hover:bg-muted"
                >
                  {section.ar}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid gap-3">
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 rounded-2xl border bg-card p-4"
            >
              <h2 className="font-black">{section.ar}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{body[section.id]!.ar}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
