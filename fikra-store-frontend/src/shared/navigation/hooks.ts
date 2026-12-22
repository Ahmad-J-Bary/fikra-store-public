import { useLocation, useNavigate } from "@tanstack/react-router";

export type AppNavigateOptions = {
  replace?: boolean;
};

function pathnameOf(href: string): string {
  return new URL(href, "http://fikra.local").pathname;
}

/** Navigate with a path string such as `/admin/orders` or `/shop?offers=true`. */
export function useAppNavigate() {
  const navigate = useNavigate();
  return (href: string, options?: AppNavigateOptions) => {
    void navigate({
      to: pathnameOf(href) as never,
      href,
      ...(options?.replace ? { replace: true } : {}),
    });
  };
}

/** Current path and query string, without a leading `?` on search. */
export function useAppLocation() {
  const location = useLocation();
  return {
    pathname: location.pathname,
    search: location.searchStr.replace(/^\?/, ""),
  };
}
