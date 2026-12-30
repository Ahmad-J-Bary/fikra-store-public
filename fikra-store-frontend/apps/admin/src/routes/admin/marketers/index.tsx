import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/marketers/")({
  validateSearch: (search: Record<string, unknown>): { marketer?: string } => {
    const marketer = search["marketer"];
    return typeof marketer === "string" && marketer ? { marketer } : {};
  },
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/admin/join-requests",
      search: {
        tab: "marketers" as const,
        ...(search.marketer ? { marketer: search.marketer } : {}),
      },
    });
  },
});
