import { useApp } from "@/shared/lib/app-state";
import { currencySymbol, type Currency } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

export function CurrencySwitch({
  className,
  value,
  onChange,
}: {
  className?: string;
  value: Currency;
  onChange: (currency: Currency) => void;
}) {
  const app = useApp();
  if (app.settings.enabledCurrencies.length < 2) return null;
  return (
    <Select value={value} onValueChange={(next) => onChange(next as Currency)}>
      <SelectTrigger
        aria-label={app.t("product.chooseCurrency")}
        className={cn(
          "h-11 w-auto min-w-24 shrink-0 rounded-xl border bg-surface px-3 text-sm font-bold shadow-none hover:bg-muted",
          className,
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" className="min-w-28 rounded-xl">
        {app.settings.enabledCurrencies.map((currency) => (
          <SelectItem key={currency} value={currency} className="rounded-lg font-bold">
            {currencySymbol(currency)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
