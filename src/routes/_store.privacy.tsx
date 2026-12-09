import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/_store/privacy")({
  head: () => ({ meta: [{ title: "سياسة الخصوصية | متجر فكرة" }] }),
  component: PrivacyPage,
});

const sections = [
  { id: "what", ar: "ما نجمعه", en: "What we collect" },
  { id: "why", ar: "لماذا نجمعه", en: "Why we collect it" },
  { id: "storage", ar: "مكان التخزين", en: "Where it is stored" },
  { id: "sharing", ar: "المشاركة مع أطراف أخرى", en: "Sharing with others" },
  { id: "rights", ar: "حقوقك", en: "Your rights" },
];

const body: Record<string, { ar: string; en: string }> = {
  what: {
    ar: "نجمع اسمك ورقم هاتفك وعنوان التوصيل وملاحظات الطلب فقط.",
    en: "We collect your name, phone number, delivery address and order notes only.",
  },
  why: {
    ar: "نحتاجها للتأكد من الطلب وترتيب التوصيل والتواصل معك بشأنه.",
    en: "We need them to confirm the order, arrange delivery and talk to you about it.",
  },
  storage: {
    ar: "في هذا النموذج التجريبي تُحفظ بياناتك في متصفح جهازك فقط.",
    en: "In this prototype, your data stays in your own browser storage only.",
  },
  sharing: {
    ar: "لا نبيع بياناتك ولا نشاركها مع أي طرف آخر.",
    en: "We never sell your data and never share it with anyone else.",
  },
  rights: {
    ar: "يمكنك طلب حذف بياناتك بالتواصل معنا على واتساب في أي وقت.",
    en: "You can ask us to delete your data on WhatsApp at any time.",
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
                  {section[app.lang]}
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
              <h2 className="font-black">{section[app.lang]}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{body[section.id]![app.lang]}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
