import { Link } from "@tanstack/react-router";
import type { AriaAttributes, MouseEventHandler, ReactNode } from "react";

type AppLinkProps = {
  href: string;
  className?: string;
  children?: ReactNode;
  activeOptions?: { exact?: boolean; includeSearch?: boolean };
  onClick?: MouseEventHandler<HTMLAnchorElement> | undefined;
  title?: string | undefined;
  "aria-label"?: string | undefined;
  "aria-current"?: AriaAttributes["aria-current"] | undefined;
};

function pathnameOf(href: string): string {
  return new URL(href, "http://fikra.local").pathname;
}

/** Framework-neutral link. The TanStack Start shell supplies the real router link. */
export function AppLink({
  href,
  className,
  children,
  activeOptions,
  onClick,
  title,
  "aria-label": ariaLabel,
  "aria-current": ariaCurrent,
}: AppLinkProps) {
  return (
    <Link
      to={pathnameOf(href) as never}
      href={href}
      {...(activeOptions ? { activeOptions } : {})}
      {...(className ? { className } : {})}
      {...(onClick ? { onClick } : {})}
      {...(title ? { title } : {})}
      {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
      {...(ariaCurrent ? { "aria-current": ariaCurrent } : {})}
    >
      {children}
    </Link>
  );
}
