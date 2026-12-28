import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_store/order-confirmation/$orderNo")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/account/orders/$orderNo",
      params: { orderNo: params.orderNo },
      search: { placed: true },
    });
  },
  head: () => ({ meta: [{ title: "تم استلام الطلب | متجر فكرة" }] }),
});