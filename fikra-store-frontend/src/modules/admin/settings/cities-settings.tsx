import { Loader2, MapPin, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CityPanel, type CityDraft } from "@/modules/admin/settings/city-panel";
import { RecordWorkspace, selectedRecordClass } from "@/modules/admin/record-workspace";
import { api, type ApiDeliveryCity } from "@/shared/lib/api";
import { useApp } from "@/shared/lib/app-state";
import { USD_TO_SYP } from "@/shared/lib/store-config";
import { cn } from "@/shared/lib/utils";
import { ConfirmDialog, EmptyState } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

type CityRow = {
  id: string;
  name: string;
  usd: string;
  syp: string;
};

const round2 = (value: number) => (Math.round(value * 100) / 100).toFixed(2);

function rowFromApi(city: ApiDeliveryCity, rate: number): CityRow {
  const usd = city.shippingUsd;
  return {
    id: city.id,
    name: city.name,
    usd: round2(usd),
    syp: round2(usd * rate),
  };
}

function emptyDraft(): CityDraft {
  return { id: null, name: "", usd: "0", syp: "0" };
}

export function CitiesSettings({ tab, t }: { tab: string; t: (key: string) => string }) {
  const app = useApp();
  const [rate, setRate] = useState(() => (USD_TO_SYP > 0 ? USD_TO_SYP : 1));
  const [rows, setRows] = useState<CityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [draft, setDraft] = useState<CityDraft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CityRow | null>(null);

  useEffect(() => {
    if (tab !== "cities") return;
    let alive = true;
    let loadedRate = USD_TO_SYP > 0 ? USD_TO_SYP : 1;
    const load = async () => {
      try {
        const data = await api.rate();
        if (data.usdToSyp > 0) loadedRate = data.usdToSyp;
      } catch {
        /* keep the cached rate */
      }
      if (!alive) return;
      setRate(loadedRate);
      try {
        const cities = await api.adminCities();
        if (alive) setRows(cities.map((city) => rowFromApi(city, loadedRate)));
      } catch {
        toast.error(t("common.error"));
      } finally {
        if (alive) setLoading(false);
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, [tab, t]);

  if (tab !== "cities") return null;

  const isNew = draft.id === null;
  const selectedId = panelOpen && !isNew ? draft.id : null;

  const closePanel = () => {
    setPanelOpen(false);
    setDraft(emptyDraft());
    setBusy(false);
  };

  const openNew = () => {
    setDraft({ ...emptyDraft(), syp: round2(0) });
    setPanelOpen(true);
  };

  const openEdit = (row: CityRow) => {
    setDraft({ id: row.id, name: row.name, usd: row.usd, syp: row.syp });
    setPanelOpen(true);
  };

  const saveDraft = async () => {
    const name = draft.name.trim();
    const shippingUsd = Number(draft.usd);
    if (!name) {
      toast.error(t("settings.cityName"));
      return;
    }
    if (!Number.isFinite(shippingUsd) || shippingUsd < 0) {
      toast.error(t("settings.cityShippingUsd"));
      return;
    }
    setBusy(true);
    try {
      const saved = await api.saveCity(draft.id, { name, shippingUsd, active: true });
      const next = rowFromApi(saved, rate);
      setRows((current) =>
        draft.id ? current.map((row) => (row.id === draft.id ? next : row)) : [...current, next],
      );
      toast.success(t("settings.citySaved"));
      closePanel();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t("common.error"));
      setBusy(false);
    }
  };

  const confirmDelete = (row: CityRow) => {
    setDeleteTarget(row);
  };

  const runDelete = (target: CityRow) => {
    void api
      .deleteCity(target.id)
      .then(() => {
        setRows((current) => current.filter((row) => row.id !== target.id));
        if (draft.id === target.id) closePanel();
        toast.success(t("common.done"));
      })
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : t("common.error")),
      );
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-card p-4">
      <RecordWorkspace
        open={panelOpen}
        isRtl={app.isRtl}
        panel={
          <div className="flex min-h-0 w-full shrink-0 self-stretch overflow-hidden md:h-full md:w-100">
            <CityPanel
              draft={draft}
              busy={busy}
              isNew={isNew}
              rate={rate}
              onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
              onClose={closePanel}
              onSave={() => void saveDraft()}
              onDelete={() =>
                draft.id &&
                confirmDelete({ id: draft.id, name: draft.name, usd: draft.usd, syp: draft.syp })
              }
              t={t}
            />
          </div>
        }
      >
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black">{t("settings.citiesTitle")}</h2>
            <Button type="button" className="h-10 rounded-xl px-3 text-xs" onClick={openNew}>
              <Plus className="size-4" aria-hidden />
              {t("settings.addCity")}
            </Button>
          </div>

          {loading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t("common.loading")}
            </p>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<MapPin className="size-6" />}
              title={t("settings.citiesEmpty")}
              body=""
              action={
                <Button type="button" className="h-11 rounded-xl" onClick={openNew}>
                  {t("settings.addCity")}
                </Button>
              }
            />
          ) : (
            <ul className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto">
              {rows.map((row) => {
                const selected = row.id === selectedId;
                return (
                  <li key={row.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => openEdit(row)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openEdit(row);
                        }
                      }}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border bg-card p-3 text-start transition",
                        selected && selectedRecordClass,
                      )}
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs font-black">
                        {row.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold">{row.name}</p>
                        <p className="ltr-iso truncate text-[11px] tabular-nums text-muted-foreground">
                          ${row.usd} · {row.syp} ل.س
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          aria-label={t("common.more")}
                          className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <MoreHorizontal className="size-4" aria-hidden />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onSelect={() => {
                              window.setTimeout(() => openEdit(row), 0);
                            }}
                          >
                            <Pencil className="size-4" aria-hidden />
                            {t("common.edit")}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-danger"
                            onSelect={() => window.setTimeout(() => confirmDelete(row), 0)}
                          >
                            <Trash2 className="size-4" aria-hidden />
                            {t("common.delete")}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </RecordWorkspace>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t("settings.deleteCity")}
        body={t("settings.deleteCityBody")}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          setDeleteTarget(null);
          runDelete(target);
        }}
      />
    </section>
  );
}
