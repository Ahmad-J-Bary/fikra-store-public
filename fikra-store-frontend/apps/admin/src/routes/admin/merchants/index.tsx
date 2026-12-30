import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/merchants/")({
  validateSearch: (search: Record<string, unknown>): { application?: string } => {
    const application = search["application"];
    return typeof application === "string" && application ? { application } : {};
  },
  beforeLoad: ({ search }) => {
    throw redirect({
      to: "/admin/join-requests",
      search: {
        tab: "merchants" as const,
        ...(search.application ? { application: search.application } : {}),
      },
    });
  },
});
