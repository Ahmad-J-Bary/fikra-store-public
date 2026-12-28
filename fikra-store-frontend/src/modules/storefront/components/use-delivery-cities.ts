import { useEffect, useMemo, useState } from "react";
import { api, type ApiDeliveryCity } from "@/shared/lib/api";
import { DELIVERY_CITIES } from "@/shared/lib/cart-contact";

export type DeliveryCityOption = { name: string; shippingUsd: number };

export function useDeliveryCities(selectedCity: string) {
  const [cities, setCities] = useState<ApiDeliveryCity[]>([]);

  useEffect(() => {
    let alive = true;
    api
      .cities()
      .then((rows) => {
        if (alive) setCities(rows);
      })
      .catch(() => {
        /* keep the built-in list when the API is offline */
      });
    return () => {
      alive = false;
    };
  }, []);

  const options = useMemo((): DeliveryCityOption[] => {
    const base =
      cities.length > 0
        ? cities.map((city) => ({ name: city.name, shippingUsd: city.shippingUsd }))
        : DELIVERY_CITIES.map((name) => ({ name, shippingUsd: 0 }));
    const current = selectedCity.trim();
    if (current && !base.some((city) => city.name === current)) {
      return [{ name: current, shippingUsd: 0 }, ...base];
    }
    return base;
  }, [cities, selectedCity]);

  const shippingUsd =
    options.find((city) => city.name === selectedCity.trim())?.shippingUsd ?? 0;

  return { options, shippingUsd };
}