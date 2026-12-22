import { QueryClient } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { AppLink } from "@/shared/navigation";

function renderOffersApp() {
  const rootRoute = createRootRoute({
    component: () => (
      <>
        <AppLink href="/shop?offers=true">offers</AppLink>
        <AppLink href="/product/demo-slug">product</AppLink>
        <Outlet />
      </>
    ),
  });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => <div>home</div>,
  });
  const shopRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/shop",
    validateSearch: (search: Record<string, unknown>) => ({
      ...(search["offers"] === true || search["offers"] === "1" ? { offers: true as const } : {}),
    }),
    component: function ShopPage() {
      const search = shopRoute.useSearch() as { offers?: boolean };
      return <div>{search.offers ? "offers-on" : "offers-off"}</div>;
    },
  });
  const productRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/product/$",
    component: function ProductPage() {
      const { _splat } = productRoute.useParams();
      return <div>{`product:${_splat}`}</div>;
    },
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, shopRoute, productRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(<RouterProvider router={router} />);
  return router;
}

describe("navigation adapter hrefs", () => {
  it("keeps shop offers when AppLink uses a path string", async () => {
    renderOffersApp();
    expect(await screen.findByText("home")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "offers" }));
    expect(await screen.findByText("offers-on")).toBeInTheDocument();
  });

  it("opens a product splat from a path string", async () => {
    renderOffersApp();
    expect(await screen.findByText("home")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "product" }));
    expect(await screen.findByText("product:demo-slug")).toBeInTheDocument();
  });

  it("keeps live shop offers search as a boolean", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });
    const location = router.buildLocation({ href: "/shop?offers=true" } as never);
    expect(location.pathname).toBe("/shop");
    expect(location.search).toMatchObject({ offers: true });
  });
});
