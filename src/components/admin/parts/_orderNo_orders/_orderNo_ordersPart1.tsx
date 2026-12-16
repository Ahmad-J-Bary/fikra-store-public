// @ts-nocheck
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ChevronLeft,
  FileDown,
  FileText,
  MessageCircle,
  MoreHorizontal,
  Phone,
  Printer,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useApp } from "@/lib/app-state";
import { waLink } from "@/lib/format";
import { sendOrderPdfToWhatsApp } from "@/lib/order-whatsapp";
import {
  nextStatus,
  orderGrandUsd,
  type Currency,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/mock";
import { DEMO_USD_TO_SYP } from "@/lib/store-config";
import { cn } from "@/lib/utils";
import { AdminShell } from "@/components/admin/AdminShell";
import { InvoiceBadge, StatusBadge } from "@/components/kit";
import { ProductArt } from "@/components/store/ProductArt";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function _orderNo_ordersPart1(props: Record<string, any>) {
  const { app, order, t, total } = props;
  return (
    <>
<div className="flex min-w-0 shrink-0 flex-col lg:min-h-0 lg:shrink">
          <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-card lg:flex-1">
            <div className="max-h-[60vh] overflow-auto lg:max-h-none lg:min-h-0 lg:flex-1">
              <table className="admin-table sticky-head w-full min-w-[520px] text-sm">
                <thead className="bg-surface-muted text-xs text-muted-foreground">
                  <tr>
                    {[
                      t("invoice.item"),
                      t("invoice.barcode"),
                      t("invoice.qty"),
                      t("invoice.unit"),
                      t("common.discount"),
                      t("invoice.lineTotal"),
                    ].map((label) => (
                      <th key={label} className="px-3 py-2.5 text-start font-bold">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {order.lines.map((line) => {
                    const product = app.productById(line.productId);
                    return (
                      <tr
                        key={line.productId}
                        className="border-t transition hover:bg-surface-muted/60"
                      >
                        <td className="px-3 py-2.5">
                          <span className="flex items-center gap-2">
                            <span className="size-9 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                              {product?.hues[0] !== undefined && product && (
                                <ProductArt
                                  product={product}
                                  className="size-full"
                                  iconClass="size-4"
                                />
                              )}
                            </span>
                            <span className="line-clamp-2 font-bold">{line.name[app.lang]}</span>
                          </span>
                        </td>
                        <td className="ltr-iso px-3 py-2.5 text-xs">{product?.barcode ?? "—"}</td>
                        <td className="ltr-iso px-3 py-2.5">{line.qty}</td>
                        <td className="ltr-iso px-3 py-2.5">{app.money(line.unitUsd)}</td>
                        <td className="ltr-iso px-3 py-2.5">
                          {line.discountPct > 0 ? `-${line.discountPct}%` : "—"}
                        </td>
                        <td className="ltr-iso px-3 py-2.5 font-bold">
                          {app.money(line.unitUsd * line.qty)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="grid gap-1.5 border-t bg-surface-muted px-3 py-2.5 text-sm font-bold">
              {Boolean(order.couponDiscountUsd && order.couponDiscountUsd > 0) && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span>{t("cart.subtotal")}</span>
                    <span className="ltr-iso">
                      {app.money(
                        order.lines.reduce((sum, line) => sum + line.unitUsd * line.qty, 0),
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-success">
                    <span>{t("coupon.discountLine", { code: order.couponCode ?? "" })}</span>
                    <span className="ltr-iso">−{app.money(order.couponDiscountUsd ?? 0)}</span>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between gap-2">
                <span>{t("common.total")}</span>
                <span className="ltr-iso text-lg font-black">{app.money(total)}</span>
              </div>
            </div>
            {order.note && (
              <p className="m-3 rounded-xl border p-2.5 text-xs">
                <span className="font-bold">{t("adminOrders.customerNote")}:</span> {order.note}
              </p>
            )}
          </section>
        </div>
    </>
  );
}
