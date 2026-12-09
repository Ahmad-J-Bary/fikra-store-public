import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/_store/terms")({
  head: () => ({ meta: [{ title: "الشروط والأحكام | متجر فكرة" }] }),
  component: TermsPage,
});

const sections = [
  { id: "orders", ar: "الطلبات والتأكيد", en: "Orders and confirmation" },
  { id: "prices", ar: "الأسعار والعملات", en: "Prices and currencies" },
  { id: "delivery", ar: "التوصيل", en: "Delivery" },
  { id: "payment", ar: "الدفع", en: "Payment" },
  { id: "cancellation", ar: "الإلغاء والتعديل", en: "Cancellation and changes" },
];

const body: Record<string, { ar: string; en: string }> = {
  orders: {
    ar: "يُعتبر الطلب مؤكداً عندما يؤكده المتجر عبر واتساب. يمكن أن يبقى الطلب بانتظار التأكيد حتى نتواصل معك.",
    en: "An order is confirmed when the store confirms it on WhatsApp. Orders can stay awaiting confirmation until we reach you.",
  },
  prices: {
    ar: "تُعرض الأسعار بعملة العرض التي تختارها، وقد تختلف قليلاً بسبب سعر الصرف. المبلغ النهائي للفاتورة يؤكده المتجر عند التواصل.",
    en: "Prices are shown in the display currency you choose and can shift slightly with the exchange rate. The final invoice amount is confirmed by the store.",
  },
  delivery: {
    ar: "التوصيل يتم ترتيبه معك حسب منطقتك، ولا تُحسب رسوم توصيل في هذا النموذج.",
    en: "Delivery is arranged with you for your area; no delivery fee is calculated in this prototype.",
  },
  payment: {
    ar: "الدفع يتم الاتفاق عليه مع المتجر خارج النظام ولا يوجد دفع إلكتروني هنا.",
    en: "Payment is agreed with the store outside the system; no online payment exists here.",
  },
  cancellation: {
    ar: "يمكن إلغاء الطلب قبل بدء التجهيز، ويُظهر سجل الطلب أي تغيير في الحالة.",
    en: "Orders can be cancelled before preparation starts, and the order history shows every status change.",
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
