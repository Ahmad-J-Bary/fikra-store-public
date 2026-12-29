import { api } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { type Currency } from "@/shared/lib/format";
import { USD_TO_SYP } from "@/shared/lib/store-config";
import { toast } from "sonner";

export function useCheckoutCurrency() {
  const app = useApp();
  const checkoutCurrency = app.checkoutCurrency ?? app.currency;
  const checkoutRate = checkoutCurrency === "SYP" ? USD_TO_SYP : 1;

  const setCheckoutCurrency = (currency: Currency) => {
    if (checkoutCurrency === currency) return;
    app.setCheckoutCurrency(currency);
    if (app.role === "customer") {
      void api.saveCustomerProfile({ displayCurrency: currency }).catch(() => {
        toast.error(app.t("common.error"));
      });
    }
  };

  return { checkoutCurrency, checkoutRate, setCheckoutCurrency };
}