import type { ReactNode } from "react";

/** Presentational page frame. Navigation stays in the app shell. */
export function StorePage({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-7xl px-4 pt-4 md:pt-6">{children}</div>;
}
