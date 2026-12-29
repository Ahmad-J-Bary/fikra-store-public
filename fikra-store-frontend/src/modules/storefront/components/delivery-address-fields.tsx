import { Field } from "@/shared/kit";
import { cn } from "@/shared/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { useDeliveryCities, type DeliveryCityOption } from "@/modules/storefront/components/use-delivery-cities";
import { useApp } from "@/shared/lib/app-state";

export function DeliveryAddressFields({
  city,
  address,
  onCityChange,
  onAddressChange,
  errors,
  idPrefix = "delivery",
  formatShipping,
  formatShippingTrigger,
  cityInline = true,
  addressInline = false,
  showShipping = true,
}: {
  city: string;
  address: string;
  onCityChange: (city: string) => void;
  onAddressChange: (address: string) => void;
  errors?: { city?: string | undefined; address?: string | undefined };
  idPrefix?: string;
  formatShipping?: (usd: number, option: DeliveryCityOption) => string;
  /** Shorter label in the closed select (cart trigger); list still uses formatShipping. */
  formatShippingTrigger?: (usd: number, option: DeliveryCityOption) => string;
  cityInline?: boolean;
  addressInline?: boolean;
  /** Cart shows delivery fee in the city list; account shows names only. */
  showShipping?: boolean;
}) {
  const { t } = useApp();
  const { options } = useDeliveryCities(city);
  const selectedCity = options.find((option) => option.name === city.trim());

  const labelForCity = (option: DeliveryCityOption) => {
    if (!showShipping) return option.name;
    if (formatShipping) return formatShipping(option.shippingUsd, option);
    if (option.shippingUsd > 0) {
      return `${option.name} — ${t("cart.shippingRow")} ${option.shippingUsd}$`;
    }
    return `${option.name} — ${t("cart.shippingFree")}`;
  };

  const triggerLabel =
    selectedCity && showShipping
      ? formatShippingTrigger
        ? formatShippingTrigger(selectedCity.shippingUsd, selectedCity)
        : labelForCity(selectedCity)
      : selectedCity?.name;

  return (
    <>
      <Field
        label={t("checkout.city")}
        htmlFor={`${idPrefix}-city`}
        error={errors?.city}
        required
        inline={cityInline}
      >
        <Select {...(city ? { value: city } : {})} onValueChange={onCityChange}>
          <SelectTrigger
            id={`${idPrefix}-city`}
            className={cn(
              "h-11 min-w-0 gap-2 text-xs sm:text-sm",
              cityInline ? "flex-1 basis-0" : "w-full",
              formatShippingTrigger && "h-auto min-h-11 py-1.5 whitespace-normal",
            )}
          >
            {formatShippingTrigger && city.trim() && triggerLabel ? (
              <span className="line-clamp-2 min-w-0 flex-1 break-words text-start text-xs leading-snug sm:text-sm">
                {triggerLabel}
              </span>
            ) : (
              <SelectValue placeholder={t("cart.chooseCity")} />
            )}
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.name} value={option.name}>
                {labelForCity(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field
        label={t("cart.yourAddress")}
        htmlFor={`${idPrefix}-address`}
        error={errors?.address}
        required
        inline={addressInline}
      >
        <Textarea
          id={`${idPrefix}-address`}
          value={address}
          onChange={(event) => onAddressChange(event.target.value)}
          rows={2}
          placeholder={t("cart.addressPlaceholder")}
          autoComplete="street-address"
          className={cn("min-h-11", addressInline && "min-w-0 flex-1 basis-0")}
        />
      </Field>
    </>
  );
}