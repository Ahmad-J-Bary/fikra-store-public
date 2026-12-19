import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Skeleton } from "@/shared/kit";

export const Route = createFileRoute("/_store/checkout")({
  head: () => ({ meta: [{ title: "إتمام الطلب | متجر فكرة" }] }),
  component: CheckoutRedirect,
});

function CheckoutRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: "/cart" });
  }, [navigate]);
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6">
      <Skeleton className="h-8 w-48" />
    </div>
  );
}
