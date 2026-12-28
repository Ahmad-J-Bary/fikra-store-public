import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DeliveryAddressFields } from "@/modules/storefront/components/delivery-address-fields";
import { useApp } from "@/shared/lib/app-state";
import { loadCartContact, saveCartContact } from "@/shared/lib/cart-contact";
import { Button } from "@/shared/ui/button";

export function AccountDeliveryAddress() {
  const app = useApp();
  const { t } = app;
  const saved = app.addresses[0];
  const [city, setCity] = useState(saved?.city ?? "");
  const [address, setAddress] = useState(saved?.address ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCity(saved?.city ?? "");
    setAddress(saved?.address ?? "");
  }, [saved?.city, saved?.address]);

  const save = () => {
    if (!city.trim() || !address.trim()) {
      setError(t("checkout.requiredField"));
      return;
    }
    setError(null);
    app.setDeliveryAddress({ city: city.trim(), address: address.trim() });
    const contact = loadCartContact();
    saveCartContact({ ...contact, city: city.trim(), address: address.trim() });
    toast.success(t("common.done"));
  };

  return (
    <section className="rounded-3xl border bg-card p-5 sm:p-6">
      <h2 className="text-lg font-extrabold">{t("account.deliveryAddress")}</h2>
      <div className="mt-4 grid gap-3">
        <DeliveryAddressFields
          idPrefix="account-delivery"
          city={city}
          address={address}
          onCityChange={setCity}
          onAddressChange={setAddress}
          showShipping={false}
          errors={{
            city: error && !city.trim() ? error : undefined,
            address: error && !address.trim() ? error : undefined,
          }}
        />
        <Button type="button" className="h-11 rounded-xl" onClick={save}>
          {t("common.saveChanges")}
        </Button>
      </div>
    </section>
  );
}