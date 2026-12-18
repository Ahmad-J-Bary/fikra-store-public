import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useApp } from "@/shared/lib/app-state";

export const Route = createFileRoute("/_store/terms")({
  head: () => ({ meta: [{ title: "الشروط والأحكام | متجر فكرة" }] }),
  component: TermsPage,
});

const sections = [
  { id: "orders", ar: "الطلبات والتأكيد" },
  { id: "prices", ar: "الأسعار والعملات" },
  { id: "delivery", ar: "التوصيل" },
  { id: "payment", ar: "الدفع" },
  { id: "cancellation", ar: "الإلغاء والتعديل" },
];

const body: Record<string, { ar: string;}> = {
  orders: {
    ar: "يُعتبر الطلب مؤكداً عندما يؤكده المتجر عبر واتساب. يمكن أن يبقى الطلب بانتظار التأكيد حتى نتواصل معك.",
  },
  prices: {
    ar: "تُعرض الأسعار بعملة العرض التي تختارها، وقد تختلف قليلاً بسبب سعر الصرف. المبلغ النهائي للفاتورة يؤكده المتجر عند التواصل.",
  },
  delivery: {
    ar: "التوصيل يتم ترتيبه معك حسب منطقتك، ولا تُحسب رسوم توصيل في هذا النموذج.",
  },
  payment: {
    ar: "الدفع يتم الاتفاق عليه مع المتجر خارج النظام ولا يوجد دفع إلكتروني هنا.",
  },
  cancellation: {
    ar: "يمكن إلغاء الطلب قبل بدء التجهيز، ويُظهر سجل الطلب أي تغيير في الحالة.",
  },
};

function TermsPage() {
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
        <span className="font-bold text-foreground">{t("content.termsTitle")}</span>
      </nav>

      <h1 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">
        {t("content.termsTitle")}
      </h1>
      <p className="text-xs text-muted-foreground">
        {t("content.lastUpdated")}: <span className="ltr-iso">2026-12-01</span>
      </p>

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
