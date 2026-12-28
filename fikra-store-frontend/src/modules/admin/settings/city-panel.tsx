import { Loader2, MapPin, Trash2 } from "lucide-react";
import { RecordPanelShell } from "@/modules/admin/record-panel-shell";
import { Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

export type CityDraft = {
  id: string | null;
  name: string;
  usd: string;
  syp: string;
};

export function CityMoneyFields({
  usd,
  syp,
  onUsd,
  onSyp,
  usdId,
  sypId,
  t,
}: {
  usd: string;
  syp: string;
  onUsd: (value: string) => void;
  onSyp: (value: string) => void;
  usdId: string;
  sypId: string;
  t: (key: string) => string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Field label={t("settings.cityShippingUsd")} htmlFor={usdId}>
        <Input
          id={usdId}
          value={usd}
          onChange={(event) => onUsd(event.target.value.replace(/[^\d.]/g, ""))}
          inputMode="decimal"
          className="ltr-iso h-11 tabular-nums"
        />
      </Field>
      <Field label={t("settings.cityShippingSyp")} htmlFor={sypId}>
        <Input
          id={sypId}
          value={syp}
          onChange={(event) => onSyp(event.target.value.replace(/[^\d.]/g, ""))}
          inputMode="decimal"
          className="ltr-iso h-11 tabular-nums"
        />
      </Field>
    </div>
  );
}

export function CityPanel({
  draft,
  busy,
  isNew,
  rate: _rate,
  onChange,
  onClose,
  onSave,
  onDelete,
  t,
}: {
  draft: CityDraft;
  busy: boolean;
  isNew: boolean;
  rate: number;
  onChange: (patch: Partial<CityDraft>) => void;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
  t: (key: string) => string;
}) {
  const prefix = isNew ? "new" : (draft.id ?? "edit");

  return (
    <RecordPanelShell
      label={isNew ? t("settings.addCity") : t("settings.citiesTitle")}
      icon={<MapPin className="size-3.5" aria-hidden />}
      title={isNew ? t("settings.addCity") : draft.name || t("settings.cityName")}
      closeLabel={t("dock.close")}
      onClose={onClose}
      footer={
        <>
          {!isNew ? (
            <Button
              type="button"
              variant="outline"
              className="h-11 min-h-11 rounded-xl text-danger md:h-10"
              disabled={busy}
              onClick={onDelete}
            >
              <Trash2 className="size-4" aria-hidden />
              {t("common.delete")}
            </Button>
          ) : null}
          <span className="min-w-0 flex-1" />
          <Button
            type="button"
            className="h-11 min-h-11 rounded-xl md:h-10"
            disabled={busy}
            onClick={onSave}
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {t("common.save")}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <Field label={t("settings.cityName")} htmlFor={`city-name-${prefix}`}>
          <Input
            id={`city-name-${prefix}`}
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
            className="h-11"
          />
        </Field>
        <CityMoneyFields
          usd={draft.usd}
          syp={draft.syp}
          usdId={`city-usd-${prefix}`}
          sypId={`city-syp-${prefix}`}
          t={t}
          onUsd={(clean) => {
            const value = Number(clean);
            onChange({
              usd: clean,
              ...(Number.isFinite(value) ? { syp: round2(value * _rate) } : {}),
            });
          }}
          onSyp={(clean) => {
            const value = Number(clean);
            onChange({
              syp: clean,
              ...(Number.isFinite(value) ? { usd: round2(value / _rate) } : {}),
            });
          }}
        />
      </div>
    </RecordPanelShell>
  );
}

const round2 = (value: number) => (Math.round(value * 100) / 100).toFixed(2);
