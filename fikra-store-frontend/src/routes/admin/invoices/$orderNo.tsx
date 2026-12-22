import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/invoices/$orderNo")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/admin/orders",
      search: { order: params.orderNo, invoice: true },
    });
  },
});
