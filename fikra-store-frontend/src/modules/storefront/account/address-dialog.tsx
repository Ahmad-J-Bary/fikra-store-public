import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/shared/lib/app-state";
import { Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";

export function AddressDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: { id?: string; label: string; city: string; address: string };
}) {
  const app = useApp();
  const { t } = app;
  const [label, setLabel] = useState(initial?.label ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {initial?.id ? t("account.editAddress") : t("account.addAddress")}
          </DialogTitle>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!city.trim() || !address.trim()) {
              setError(t("checkout.requiredField"));
              return;
            }
            if (initial?.id) {
              app.updateAddress({
                id: initial.id,
                label: label.trim() || t("account.addresses"),
                city,
                address,
              });
            } else {
              app.addAddress({ label: label.trim() || t("account.addresses"), city, address });
            }
            toast.success(t("common.done"));
            onOpenChange(false);
          }}
        >
          <Field label={t("account.addresses")} htmlFor="addr-label">
            <Input
              id="addr-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              className="h-11"
              placeholder="المنزل"
            />
          </Field>
          <Field label={t("checkout.city")} htmlFor="addr-city" required error={error ?? undefined}>
            <Input
              id="addr-city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              className="h-11"
            />
          </Field>
          <Field label={t("checkout.address")} htmlFor="addr-line" required>
            <Input
              id="addr-line"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="h-11"
            />
          </Field>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit">{t("common.save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
