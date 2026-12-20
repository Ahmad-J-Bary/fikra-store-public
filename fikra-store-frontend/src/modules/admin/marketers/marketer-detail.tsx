// @ts-nocheck
import { createFileRoute } from "@tanstack/react-router";
import { Handshake, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  api,
  type MarketerAdminOrder,
  type MarketerAdminRow,
  type MarketerDefaults,
  type MarketerStatus,
} from "@/shared/lib/api";
import { useAdminPref } from "@/shared/lib/admin-prefs";
import { useApp } from "@/shared/lib/app-state";
import { cn } from "@/shared/lib/utils";
import { AdminSearch } from "@/modules/admin/AdminToolbar";
import { ConfirmDialog, EmptyState, Field } from "@/shared/kit";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

function channelLabel(t: (key: string) => string, channel: string) {
  const keys: Record<string, string> = {
    instagram: "adminMarketers.channelInstagram",
    tiktok: "adminMarketers.channelTiktok",
    facebook: "adminMarketers.channelFacebook",
    whatsapp: "adminMarketers.channelWhatsapp",
    snapchat: "adminMarketers.channelSnapchat",
    website: "adminMarketers.channelWebsite",
    other: "adminMarketers.channelOther",
  };
  return keys[channel] ? t(keys[channel]) : channel;
}

function payoutLabel(t: (key: string) => string, method: string) {
  const keys: Record<string, string> = {
    cash: "adminMarketers.payoutCash",
    shamcash: "adminMarketers.payoutShamcash",
    syriatel: "adminMarketers.payoutSyriatel",
  };
  return keys[method] ? t(keys[method]) : method;
}

export function MarketerDetail(props: Record<string, any>) {
  const { app, busy, commissionKey, confirm, detailFor, detailLoading, earnedOrders, marketerOrders, payCommission, runConfirm, setConfirm, setDetailFor, setDetailOrders, statusKey, statusTone, t } = props;
  return (
    <>
<Dialog
        open={Boolean(detailFor)}
        onOpenChange={(open) => {
          if (!open) {
            setDetailFor(null);
            setDetailOrders([]);
          }
        }}
      >
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t("adminMarketers.details")}
              {detailFor ? ` — ${detailFor.fullName}` : ""}
            </DialogTitle>
          </DialogHeader>
          {detailFor && (
            <div className="grid gap-3">
              <section className="rounded-2xl bg-surface-muted p-3 text-xs">
                <h3 className="font-black">{t("adminMarketers.profile")}</h3>
                <dl className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("marketer.phone")}</dt>
                    <dd className="ltr-iso font-bold">{detailFor.phone}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.colCode")}</dt>
                    <dd className="ltr-iso font-bold">{detailFor.code || "—"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.colStatus")}</dt>
                    <dd>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-bold",
                          statusTone(detailFor.status),
                        )}
                      >
                        {t(statusKey(detailFor.status))}
                      </span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.joined")}</dt>
                    <dd>{app.date(detailFor.createdAt)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.colDiscount")}</dt>
                    <dd className="ltr-iso font-bold">{detailFor.customerDiscountPct}%</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground">{t("adminMarketers.colCommission")}</dt>
                    <dd className="ltr-iso font-bold">{detailFor.commissionPct}%</dd>
                  </div>
                </dl>
                <div className="mt-2 border-t pt-2">
                  <p className="font-bold">{t("adminMarketers.channels")}</p>
                  {Array.isArray(detailFor.channels) && detailFor.channels.length > 0 ? (
                    <p className="mt-1 flex flex-wrap gap-2 text-muted-foreground">
                      {detailFor.channels.map((channel: string) => (
                        <span key={channel}>{channelLabel(t, channel)}</span>
                      ))}
                    </p>
                  ) : (
                    <p className="mt-1 text-muted-foreground">{t("adminMarketers.noChannels")}</p>
                  )}
                  {detailFor.profileLink ? (
                    <p className="mt-2">
                      <span className="font-bold">{t("adminMarketers.profileLink")}:</span>{" "}
                      <span className="ltr-iso text-muted-foreground">{detailFor.profileLink}</span>
                    </p>
                  ) : null}
                  <p className="mt-2 font-bold">{t("adminMarketers.payouts")}</p>
                  {Array.isArray(detailFor.payoutMethods) && detailFor.payoutMethods.length > 0 ? (
                    <ul className="mt-1 grid gap-1 text-muted-foreground">
                      {detailFor.payoutMethods.map(
                        (method: { k: string; details?: { number?: string } }) => (
                          <li key={method.k}>
                            {payoutLabel(t, method.k)}
                            {method.details?.number ? (
                              <span className="ltr-iso"> — {method.details.number}</span>
                            ) : null}
                            {detailFor.payoutFav === method.k
                              ? ` (${t("adminMarketers.payoutFav")})`
                              : ""}
                          </li>
                        ),
                      )}
                    </ul>
                  ) : (
                    <p className="mt-1 text-muted-foreground">{t("adminMarketers.noPayouts")}</p>
                  )}
                  <p className="mt-2 font-bold">{t("adminMarketers.contact")}</p>
                  {detailFor.instagram || detailFor.whatsapp ? (
                    <p className="mt-1 flex flex-wrap gap-2 text-muted-foreground">
                      {detailFor.instagram && (
                        <span className="ltr-iso">Instagram: {detailFor.instagram}</span>
                      )}
                      {detailFor.whatsapp && (
                        <span className="ltr-iso">WhatsApp: {detailFor.whatsapp}</span>
                      )}
                    </p>
                  ) : (
                    <p className="mt-1 text-muted-foreground">{t("adminMarketers.noContact")}</p>
                  )}
                  {detailFor.note && (
                    <p className="mt-2">
                      <span className="font-bold">{t("adminMarketers.bio")}:</span> {detailFor.note}
                    </p>
                  )}
                </div>
              </section>

              <section>
                <h3 className="text-sm font-black">{t("adminMarketers.statsTitle")}</h3>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {[
                    { label: t("marketer.statsOrders"), value: String(detailFor.ordersCount) },
                    { label: t("marketer.statsSales"), value: app.money(detailFor.ordersTotalUsd) },
                    { label: t("marketer.statsPending"), value: app.money(detailFor.pendingUsd) },
                    { label: t("marketer.statsEarned"), value: app.money(detailFor.earnedUsd) },
                    { label: t("marketer.statsPaid"), value: app.money(detailFor.paidUsd) },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border bg-card p-2.5">
                      <p className="text-[11px] font-bold text-muted-foreground">{item.label}</p>
                      <p className="ltr-iso mt-1 text-sm font-black">{item.value}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black">{t("adminMarketers.ordersTitle")}</h3>
                  {earnedOrders.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => payCommission(detailFor, earnedOrders)}
                      className="h-8 rounded-lg px-2.5 text-xs font-bold"
                    >
                      {t("adminMarketers.payAll")}
                    </Button>
                  )}
                </div>
                {detailLoading ? (
                  <div className="mt-3 flex justify-center">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden />
                  </div>
                ) : marketerOrders.length === 0 ? (
                  <p className="mt-2 rounded-xl bg-surface-muted p-3 text-xs text-muted-foreground">
                    {t("adminMarketers.noOrders")}
                  </p>
                ) : (
                  <ul className="mt-2 grid max-h-80 gap-2 overflow-y-auto">
                    {marketerOrders.map((order) => (
                      <li
                        key={order.no}
                        className="flex flex-wrap items-center gap-2 rounded-xl border p-2.5 text-xs"
                      >
                        <span className="ltr-iso font-black">{order.no}</span>
                        <span className="font-bold">{order.customerName}</span>
                        <span className="text-muted-foreground">{app.date(order.createdAt)}</span>
                        <span className="ltr-iso font-bold">{app.money(order.totalUsd)}</span>
                        <span className="ltr-iso rounded-full bg-success-soft px-2 py-0.5 font-bold text-success">
                          {app.money(order.commissionUsd)}
                        </span>
                        <span className="rounded-full bg-muted px-2 py-0.5 font-bold">
                          {t(`status.${order.status}`)}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-bold",
                            order.commissionStatus === "paid"
                              ? "bg-success-soft text-success"
                              : order.commissionStatus === "void"
                                ? "bg-muted text-muted-foreground"
                                : "bg-accent text-accent-foreground",
                          )}
                        >
                          {t(commissionKey(order.commissionStatus))}
                        </span>
                        {order.commissionStatus === "earned" && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => payCommission(detailFor, [order.no])}
                            className="ms-auto h-8 rounded-lg px-2.5 text-xs font-bold"
                          >
                            {t("adminMarketers.markPaid")}
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDetailFor(null)}>
              {t("common.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm?.type === "reject"
            ? t("adminMarketers.rejectConfirm", { name: confirm.row.fullName })
            : t("adminMarketers.suspendConfirm", { name: confirm?.row.fullName ?? "" })
        }
        body={confirm?.row.phone ?? ""}
        confirmLabel={
          confirm?.type === "reject" ? t("adminMarketers.reject") : t("adminMarketers.suspend")
        }
        destructive
        onConfirm={runConfirm}
      />
    </>
  );
}
