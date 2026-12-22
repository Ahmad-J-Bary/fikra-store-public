import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { MarketerDefaultsCard } from "@/modules/admin/marketers/marketer-toolbar";

export function MarketerDefaultsSettings({ tab }: { tab: string }) {
  const { t } = useApp();
  const [draftDiscount, setDraftDiscount] = useState("5");
  const [draftCommission, setDraftCommission] = useState("5");
  const [savingDefaults, setSavingDefaults] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (tab !== "marketers") return;
    let cancelled = false;
    setLoading(true);
    void api
      .marketerDefaults()
      .then((settings) => {
        if (cancelled) return;
        setDraftDiscount(String(settings.customerDiscountPct));
        setDraftCommission(String(settings.commissionPct));
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, t]);

  const saveDefaults = () => {
    const discount = Number(draftDiscount);
    const commission = Number(draftCommission);
    if (
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > 100 ||
      !Number.isFinite(commission) ||
      commission < 0 ||
      commission > 100
    ) {
      toast.error(t("adminMarketers.pctInvalid"));
      return;
    }
    setSavingDefaults(true);
    void api
      .saveMarketerDefaults({ customerDiscountPct: discount, commissionPct: commission })
      .then((saved) => {
        setDraftDiscount(String(saved.customerDiscountPct));
        setDraftCommission(String(saved.commissionPct));
        toast.success(t("common.done"));
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      )
      .finally(() => setSavingDefaults(false));
  };

  if (tab !== "marketers") return null;
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden />
      </div>
    );
  }

  return (
    <MarketerDefaultsCard
      {...{
        draftCommission,
        draftDiscount,
        saveDefaults,
        savingDefaults,
        setDraftCommission,
        setDraftDiscount,
        t,
      }}
    />
  );
}
