import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/orders/$orderNo")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/admin/orders",
      search: { order: params.orderNo },
    });
  },
});
